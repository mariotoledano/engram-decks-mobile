import type { SQLiteDatabase } from 'expo-sqlite';

import { withDatabase, withTransaction } from '@/services/local/database';
import { deckExists, requireDeck, selectDecks } from '@/services/local/read-model';
import {
  assertNotBlank,
  badRequest,
  createId,
  normalizeTags,
  notFound,
  nowIso,
  resolveCover,
} from '@/services/local/rows';
import type { CreateDeckRequest, Deck, PatchDeckRequest, UpdateDeckRequest } from '@/types/api';

export function listDecks(): Promise<Deck[]> {
  return withDatabase(selectDecks);
}

export function getDeck(id: string): Promise<Deck> {
  return withDatabase((db) => requireDeck(db, id));
}

export function createDeck(body: CreateDeckRequest): Promise<Deck> {
  assertNotBlank(body.name, 'Name must not be blank');
  const cover = resolveCover(body.cover);
  const id = createId();
  const timestamp = nowIso();
  return withTransaction(async (db) => {
    await db.runAsync(
      `INSERT INTO decks (
        id, name, description, tags, cover_type, cover_value, flashcard_order, created_at, updated_at, last_time_studied_at
      ) VALUES (?, ?, ?, ?, ?, ?, '[]', ?, ?, NULL)`,
      id,
      body.name,
      body.description ?? null,
      JSON.stringify(normalizeTags(body.tags)),
      cover.type,
      cover.value,
      timestamp,
      timestamp,
    );
    return requireDeck(db, id);
  });
}

export function updateDeck(id: string, body: UpdateDeckRequest): Promise<Deck> {
  assertNotBlank(body.name, 'Name must not be blank');
  const cover = body.cover == null ? null : resolveCover(body.cover);
  return withTransaction(async (db) => {
    const current = await requireDeck(db, id);
    const nextCover = cover ?? current.cover ?? resolveCover(undefined);
    await db.runAsync(
      `UPDATE decks
       SET name = ?, description = ?, tags = ?, cover_type = ?, cover_value = ?, updated_at = ?
       WHERE id = ?`,
      body.name,
      body.description ?? null,
      JSON.stringify(normalizeTags(body.tags)),
      nextCover.type,
      nextCover.value,
      nowIso(),
      id,
    );
    return requireDeck(db, id);
  });
}

export function patchDeck(id: string, body: PatchDeckRequest): Promise<Deck> {
  if (body.name !== undefined) {
    assertNotBlank(body.name, 'Name must not be blank');
  }
  const cover = body.cover == null ? null : resolveCover(body.cover);
  return withTransaction(async (db) => {
    const current = await requireDeck(db, id);
    const nextCover = cover ?? current.cover ?? resolveCover(undefined);
    await db.runAsync(
      `UPDATE decks
       SET name = ?, description = ?, tags = ?, cover_type = ?, cover_value = ?, updated_at = ?
       WHERE id = ?`,
      body.name ?? current.name,
      body.description !== undefined ? body.description : (current.description ?? null),
      JSON.stringify(body.tags !== undefined ? normalizeTags(body.tags) : (current.tags ?? [])),
      nextCover.type,
      nextCover.value,
      nowIso(),
      id,
    );
    return requireDeck(db, id);
  });
}

export function deleteDeck(id: string): Promise<void> {
  return withTransaction(async (db) => {
    if (!(await deckExists(db, id))) {
      throw notFound(`Deck not found with id: ${id}`);
    }
    await db.runAsync('DELETE FROM deck_flashcards WHERE deck_id = ?', id);
    await db.runAsync('DELETE FROM decks WHERE id = ?', id);
  });
}

export async function requireKnownDecks(db: SQLiteDatabase, deckIds: readonly string[] | undefined): Promise<string[]> {
  if (deckIds == null || deckIds.length === 0) {
    return [];
  }
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const deckId of deckIds) {
    if (deckId.trim().length === 0) {
      throw badRequest('Deck id must not be blank');
    }
    if (seen.has(deckId)) {
      continue;
    }
    seen.add(deckId);
    unique.push(deckId);
  }
  for (const deckId of unique) {
    if (!(await deckExists(db, deckId))) {
      throw badRequest(`Unknown deck id: ${deckId}`);
    }
  }
  return unique;
}
