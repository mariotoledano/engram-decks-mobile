import type { SQLiteDatabase } from 'expo-sqlite';

import { withDatabase, withTransaction } from '@/services/local/database';
import { selectFlashcards } from '@/services/local/read-model';
import { normalizeTags, parseStringArray } from '@/services/local/rows';
import type { Flashcard, MaintenanceSummary } from '@/types/api';

export function getMaintenanceSummary(): Promise<MaintenanceSummary> {
  return withDatabase(async (db) => {
    const deckCount = await count(db, 'SELECT COUNT(*) AS count FROM decks');
    const flashcardCount = await count(db, 'SELECT COUNT(*) AS count FROM flashcards');
    const unlinkedCount = await count(
      db,
      `SELECT COUNT(*) AS count FROM flashcards f
       WHERE NOT EXISTS (SELECT 1 FROM deck_flashcards df WHERE df.flashcard_id = f.id)`,
    );
    const tags = await db.getAllAsync<{ tags: string }>('SELECT tags FROM flashcards');
    const distinct = new Set<string>();
    for (const row of tags) {
      for (const tag of parseStringArray(row.tags)) {
        if (tag.trim().length > 0) {
          distinct.add(tag);
        }
      }
    }
    return {
      deckCount,
      flashcardCount,
      unlinkedCount,
      tagCount: distinct.size,
    };
  });
}

export function listMaintenanceFlashcards(query: string, tag: string, deckId?: string): Promise<Flashcard[]> {
  const needle = query.trim().toLowerCase();
  const wantedTag = normalizeTags(tag.trim().length === 0 ? [] : [tag]);
  const wantedDeck = deckId?.trim() ?? '';
  return withDatabase(async (db) => {
    const cards = await selectFlashcards(db);
    return cards.filter((card) => {
      if (wantedTag.length > 0 && !(card.tags ?? []).some((item) => wantedTag.includes(item))) {
        return false;
      }
      if (wantedDeck.length > 0 && !card.deckIds.includes(wantedDeck)) {
        return false;
      }
      if (needle.length === 0) {
        return true;
      }
      return card.front.toLowerCase().includes(needle) || card.back.toLowerCase().includes(needle);
    });
  });
}

export function deleteAllDecks(): Promise<void> {
  return withTransaction(async (db) => {
    await db.runAsync('DELETE FROM deck_flashcards');
    await db.runAsync('DELETE FROM decks');
  });
}

export function deleteAllFlashcards(): Promise<void> {
  return withTransaction(async (db) => {
    await db.runAsync('DELETE FROM deck_flashcards');
    await db.runAsync('DELETE FROM flashcards');
    await db.runAsync(`UPDATE decks SET flashcard_order = '[]'`);
  });
}

export function deleteUnlinkedFlashcards(): Promise<void> {
  return withTransaction(async (db) => {
    await db.runAsync(
      `DELETE FROM flashcards
       WHERE NOT EXISTS (SELECT 1 FROM deck_flashcards df WHERE df.flashcard_id = flashcards.id)`,
    );
  });
}

async function count(db: SQLiteDatabase, sql: string): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>(sql);
  return Number(row?.count ?? 0);
}
