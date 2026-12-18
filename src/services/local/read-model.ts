import type { SQLiteDatabase } from 'expo-sqlite';

import { notFound, parseStringArray, toDeck, toFlashcard, type DeckRow, type FlashcardRow } from '@/services/local/rows';
import type { Deck, Flashcard } from '@/types/api';

const DECK_SELECT = `
SELECT
  d.id,
  d.name,
  d.description,
  d.tags,
  d.cover_type,
  d.cover_value,
  d.flashcard_order,
  d.created_at,
  d.updated_at,
  d.last_time_studied_at,
  (SELECT COUNT(*) FROM deck_flashcards df WHERE df.deck_id = d.id) AS card_count
FROM decks d
`;

export async function selectDecks(db: SQLiteDatabase): Promise<Deck[]> {
  const rows = await db.getAllAsync<DeckRow>(DECK_SELECT);
  return rows.map(toDeck);
}

export async function selectDeck(db: SQLiteDatabase, id: string): Promise<Deck | null> {
  const row = await db.getFirstAsync<DeckRow>(`${DECK_SELECT} WHERE d.id = ?`, id);
  return row == null ? null : toDeck(row);
}

export async function requireDeck(db: SQLiteDatabase, id: string): Promise<Deck> {
  const deck = await selectDeck(db, id);
  if (deck == null) {
    throw notFound(`Deck not found with id: ${id}`);
  }
  return deck;
}

export async function deckExists(db: SQLiteDatabase, id: string): Promise<boolean> {
  const row = await db.getFirstAsync<{ id: string }>('SELECT id FROM decks WHERE id = ?', id);
  return row != null;
}

export async function selectOrder(db: SQLiteDatabase, deckId: string): Promise<string[]> {
  const row = await db.getFirstAsync<{ flashcard_order: string }>(
    'SELECT flashcard_order FROM decks WHERE id = ?',
    deckId,
  );
  return row == null ? [] : parseStringArray(row.flashcard_order);
}

export async function selectDeckIds(db: SQLiteDatabase, flashcardId: string): Promise<string[]> {
  const rows = await db.getAllAsync<{ deck_id: string }>(
    'SELECT deck_id FROM deck_flashcards WHERE flashcard_id = ? ORDER BY rowid',
    flashcardId,
  );
  return rows.map((row) => row.deck_id);
}

export async function selectDeckIdMap(db: SQLiteDatabase): Promise<Map<string, string[]>> {
  const rows = await db.getAllAsync<{ flashcard_id: string; deck_id: string }>(
    'SELECT flashcard_id, deck_id FROM deck_flashcards ORDER BY rowid',
  );
  const map = new Map<string, string[]>();
  for (const row of rows) {
    const current = map.get(row.flashcard_id);
    if (current == null) {
      map.set(row.flashcard_id, [row.deck_id]);
    } else {
      current.push(row.deck_id);
    }
  }
  return map;
}

export async function selectFlashcardRow(db: SQLiteDatabase, id: string): Promise<FlashcardRow | null> {
  return db.getFirstAsync<FlashcardRow>(
    'SELECT id, front, back, tags, created_at, updated_at FROM flashcards WHERE id = ?',
    id,
  );
}

export async function selectFlashcard(db: SQLiteDatabase, id: string): Promise<Flashcard | null> {
  const row = await selectFlashcardRow(db, id);
  if (row == null) {
    return null;
  }
  return toFlashcard(row, await selectDeckIds(db, id));
}

export async function requireFlashcard(db: SQLiteDatabase, id: string): Promise<Flashcard> {
  const card = await selectFlashcard(db, id);
  if (card == null) {
    throw notFound(`Flashcard not found with id: ${id}`);
  }
  return card;
}

export async function selectFlashcards(db: SQLiteDatabase): Promise<Flashcard[]> {
  const rows = await db.getAllAsync<FlashcardRow>('SELECT id, front, back, tags, created_at, updated_at FROM flashcards');
  const membership = await selectDeckIdMap(db);
  return rows.map((row) => toFlashcard(row, membership.get(row.id) ?? []));
}

/** Cards for the library list, plus deck id and name for filters. Skips covers and deck order. */
export async function selectCardLibrary(db: SQLiteDatabase): Promise<{ cards: Flashcard[]; decks: Deck[] }> {
  const rows = await db.getAllAsync<FlashcardRow>(
    `SELECT id, front, back, tags, created_at, updated_at
     FROM flashcards
     ORDER BY COALESCE(updated_at, created_at) DESC, id ASC`,
  );
  const membership = await selectDeckIdMap(db);
  const cards = rows.map((row) => toFlashcard(row, membership.get(row.id) ?? []));
  const deckRows = await db.getAllAsync<{ id: string; name: string }>('SELECT id, name FROM decks');
  return {
    cards,
    decks: deckRows.map((row) => ({ id: row.id, name: row.name })),
  };
}

export async function selectMemberRows(db: SQLiteDatabase, deckId: string): Promise<FlashcardRow[]> {
  return db.getAllAsync<FlashcardRow>(
    `SELECT f.id, f.front, f.back, f.tags, f.created_at, f.updated_at
     FROM flashcards f
     INNER JOIN deck_flashcards df ON df.flashcard_id = f.id
     WHERE df.deck_id = ?`,
    deckId,
  );
}
