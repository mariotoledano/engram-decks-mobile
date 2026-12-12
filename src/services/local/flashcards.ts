import type { SQLiteDatabase } from 'expo-sqlite';

import { withDatabase, withTransaction } from '@/services/local/database';
import { requireKnownDecks } from '@/services/local/decks';
import {
  deckExists,
  requireDeck,
  requireFlashcard,
  selectDeckIdMap,
  selectDeckIds,
  selectFlashcards,
  selectMemberRows,
  selectOrder,
} from '@/services/local/read-model';
import {
  assertNotBlank,
  badRequest,
  createId,
  normalizeTags,
  notFound,
  nowIso,
  reconcileOrder,
  requirePermutation,
  sameOrder,
  toFlashcard,
  type FlashcardRow,
} from '@/services/local/rows';
import type { CreateFlashcardRequest, Flashcard, PatchFlashcardRequest, UpdateFlashcardRequest } from '@/types/api';

export function listFlashcards(): Promise<Flashcard[]> {
  return withDatabase(selectFlashcards);
}

export function getFlashcard(id: string): Promise<Flashcard> {
  return withDatabase((db) => requireFlashcard(db, id));
}

export function createFlashcard(body: CreateFlashcardRequest): Promise<Flashcard> {
  assertNotBlank(body.front, 'Front must not be blank');
  assertNotBlank(body.back, 'Back must not be blank');
  return withTransaction(async (db) => {
    const deckIds = await requireKnownDecks(db, body.deckIds);
    const id = createId();
    const timestamp = nowIso();
    await insertFlashcard(db, {
      id,
      front: body.front,
      back: body.back,
      tags: normalizeTags(body.tags),
      timestamp,
    });
    await replaceMembership(db, id, deckIds);
    for (const deckId of deckIds) {
      await appendToOrder(db, deckId, id);
    }
    return requireFlashcard(db, id);
  });
}

export function updateFlashcard(id: string, body: UpdateFlashcardRequest): Promise<Flashcard> {
  assertNotBlank(body.front, 'Front must not be blank');
  assertNotBlank(body.back, 'Back must not be blank');
  return withTransaction(async (db) => {
    await requireFlashcard(db, id);
    const previous = await selectDeckIds(db, id);
    const deckIds = await requireKnownDecks(db, body.deckIds);
    await db.runAsync(
      'UPDATE flashcards SET front = ?, back = ?, tags = ?, updated_at = ? WHERE id = ?',
      body.front,
      body.back,
      JSON.stringify(normalizeTags(body.tags)),
      nowIso(),
      id,
    );
    await replaceMembership(db, id, deckIds);
    await syncOrder(db, id, previous, deckIds);
    return requireFlashcard(db, id);
  });
}

export function patchFlashcard(id: string, body: PatchFlashcardRequest): Promise<Flashcard> {
  if (body.front !== undefined) {
    assertNotBlank(body.front, 'Front must not be blank');
  }
  if (body.back !== undefined) {
    assertNotBlank(body.back, 'Back must not be blank');
  }
  return withTransaction(async (db) => {
    const current = await requireFlashcard(db, id);
    await db.runAsync(
      'UPDATE flashcards SET front = ?, back = ?, tags = ?, updated_at = ? WHERE id = ?',
      body.front ?? current.front,
      body.back ?? current.back,
      JSON.stringify(body.tags !== undefined ? normalizeTags(body.tags) : (current.tags ?? [])),
      nowIso(),
      id,
    );
    return requireFlashcard(db, id);
  });
}

export function deleteFlashcard(id: string): Promise<void> {
  return withTransaction(async (db) => {
    await requireFlashcard(db, id);
    const deckIds = await selectDeckIds(db, id);
    await db.runAsync('DELETE FROM deck_flashcards WHERE flashcard_id = ?', id);
    for (const deckId of deckIds) {
      await removeFromOrder(db, deckId, id);
    }
    await db.runAsync('DELETE FROM flashcards WHERE id = ?', id);
  });
}

export function linkFlashcard(deckId: string, flashcardId: string): Promise<void> {
  return withTransaction(async (db) => {
    if (!(await deckExists(db, deckId))) {
      throw notFound(`Deck not found with id: ${deckId}`);
    }
    await requireFlashcard(db, flashcardId);
    const deckIds = await selectDeckIds(db, flashcardId);
    if (deckIds.includes(deckId)) {
      return;
    }
    await db.runAsync('INSERT INTO deck_flashcards (deck_id, flashcard_id) VALUES (?, ?)', deckId, flashcardId);
    await appendToOrder(db, deckId, flashcardId);
    await touchFlashcard(db, flashcardId);
  });
}

export function unlinkFlashcard(deckId: string, flashcardId: string): Promise<void> {
  return withTransaction(async (db) => {
    await requireFlashcard(db, flashcardId);
    const deckIds = await selectDeckIds(db, flashcardId);
    if (!deckIds.includes(deckId)) {
      return;
    }
    await db.runAsync('DELETE FROM deck_flashcards WHERE deck_id = ? AND flashcard_id = ?', deckId, flashcardId);
    await removeFromOrder(db, deckId, flashcardId);
    await touchFlashcard(db, flashcardId);
  });
}

export function listFlashcardsByDeck(deckId: string): Promise<Flashcard[]> {
  return withTransaction((db) => orderedMembers(db, deckId, true));
}

export function moveFlashcard(deckId: string, flashcardId: string, position: number): Promise<Flashcard[]> {
  return withTransaction(async (db) => {
    await requireDeck(db, deckId);
    await requireFlashcard(db, flashcardId);
    const members = await selectMemberRows(db, deckId);
    const stored = await selectOrder(db, deckId);
    const order = reconcileOrder(stored, members);
    const from = order.indexOf(flashcardId);
    if (from < 0) {
      throw badRequest('Flashcard is not in this deck');
    }
    if (!Number.isInteger(position) || position < 0 || position >= order.length) {
      throw badRequest('Position is outside the deck');
    }
    let dirty = !sameOrder(order, stored);
    if (from !== position) {
      order.splice(from, 1);
      order.splice(position, 0, flashcardId);
      dirty = true;
    }
    if (dirty) {
      await writeOrder(db, deckId, order);
    }
    return cardsInOrder(db, members, order);
  });
}

export function reorderFlashcards(deckId: string, flashcardIds: string[]): Promise<Flashcard[]> {
  return withTransaction(async (db) => {
    await requireDeck(db, deckId);
    const members = await selectMemberRows(db, deckId);
    const order = requirePermutation(
      flashcardIds,
      members.map((member) => member.id),
    );
    await writeOrder(db, deckId, order);
    return cardsInOrder(db, members, order);
  });
}

async function orderedMembers(db: SQLiteDatabase, deckId: string, repair: boolean): Promise<Flashcard[]> {
  await requireDeck(db, deckId);
  const members = await selectMemberRows(db, deckId);
  const stored = await selectOrder(db, deckId);
  const order = reconcileOrder(stored, members);
  if (repair && !sameOrder(order, stored)) {
    await writeOrder(db, deckId, order);
  }
  return cardsInOrder(db, members, order);
}

async function cardsInOrder(db: SQLiteDatabase, members: FlashcardRow[], order: readonly string[]): Promise<Flashcard[]> {
  const membership = await selectDeckIdMap(db);
  const byId = new Map(members.map((member) => [member.id, member]));
  const cards: Flashcard[] = [];
  order.forEach((id, index) => {
    const row = byId.get(id);
    if (row != null) {
      cards.push(toFlashcard(row, membership.get(row.id) ?? [], index));
    }
  });
  return cards;
}

async function insertFlashcard(
  db: SQLiteDatabase,
  card: { id: string; front: string; back: string; tags: string[]; timestamp: string },
): Promise<void> {
  await db.runAsync(
    'INSERT INTO flashcards (id, front, back, tags, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    card.id,
    card.front,
    card.back,
    JSON.stringify(card.tags),
    card.timestamp,
    card.timestamp,
  );
}

async function replaceMembership(db: SQLiteDatabase, flashcardId: string, deckIds: readonly string[]): Promise<void> {
  await db.runAsync('DELETE FROM deck_flashcards WHERE flashcard_id = ?', flashcardId);
  for (const deckId of deckIds) {
    await db.runAsync('INSERT INTO deck_flashcards (deck_id, flashcard_id) VALUES (?, ?)', deckId, flashcardId);
  }
}

async function syncOrder(
  db: SQLiteDatabase,
  flashcardId: string,
  before: readonly string[],
  after: readonly string[],
): Promise<void> {
  const next = new Set(after);
  const previous = new Set(before);
  for (const deckId of before) {
    if (!next.has(deckId)) {
      await removeFromOrder(db, deckId, flashcardId);
    }
  }
  for (const deckId of after) {
    if (!previous.has(deckId)) {
      await appendToOrder(db, deckId, flashcardId);
    }
  }
}

async function appendToOrder(db: SQLiteDatabase, deckId: string, flashcardId: string): Promise<void> {
  const order = await selectOrder(db, deckId);
  if (order.includes(flashcardId)) {
    return;
  }
  order.push(flashcardId);
  await writeOrder(db, deckId, order);
}

async function removeFromOrder(db: SQLiteDatabase, deckId: string, flashcardId: string): Promise<void> {
  const order = await selectOrder(db, deckId);
  const next = order.filter((id) => id !== flashcardId);
  if (next.length !== order.length) {
    await writeOrder(db, deckId, next);
  }
}

async function writeOrder(db: SQLiteDatabase, deckId: string, order: readonly string[]): Promise<void> {
  await db.runAsync('UPDATE decks SET flashcard_order = ? WHERE id = ?', JSON.stringify(order), deckId);
}

async function touchFlashcard(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('UPDATE flashcards SET updated_at = ? WHERE id = ?', nowIso(), id);
}
