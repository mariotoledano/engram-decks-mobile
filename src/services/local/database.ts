import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { bumpLibraryGeneration } from '@/services/library-generation';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS decks (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  tags TEXT NOT NULL,
  cover_type TEXT NOT NULL,
  cover_value TEXT NOT NULL,
  flashcard_order TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_time_studied_at TEXT
);

CREATE TABLE IF NOT EXISTS flashcards (
  id TEXT PRIMARY KEY NOT NULL,
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  tags TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS deck_flashcards (
  deck_id TEXT NOT NULL,
  flashcard_id TEXT NOT NULL,
  PRIMARY KEY (deck_id, flashcard_id)
);

CREATE INDEX IF NOT EXISTS idx_deck_flashcards_card ON deck_flashcards (flashcard_id);
CREATE INDEX IF NOT EXISTS idx_deck_flashcards_deck ON deck_flashcards (deck_id);

CREATE TABLE IF NOT EXISTS deck_usage (
  scope TEXT NOT NULL,
  deck_id TEXT NOT NULL,
  used_at TEXT NOT NULL,
  PRIMARY KEY (scope, deck_id)
);
`;

let opening: Promise<SQLiteDatabase> | null = null;
let chain: Promise<void> = Promise.resolve();
let afterLocalWrite: ((db: SQLiteDatabase) => Promise<void>) | null = null;

/**
 * Runs after a transaction that changed rows, still inside the database queue.
 * The hook must not call `withDatabase` or `withTransaction`.
 */
export function setAfterLocalWrite(hook: ((db: SQLiteDatabase) => Promise<void>) | null): void {
  afterLocalWrite = hook;
}

export function getDatabase(): Promise<SQLiteDatabase> {
  if (opening == null) {
    opening = open().catch((error: unknown) => {
      opening = null;
      throw error;
    });
  }
  return opening;
}

async function open(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync('engram-decks.db');
  await db.execAsync(SCHEMA);
  return db;
}

/** Runs one local read or write at a time so statements from different screens do not interleave. */
export function withDatabase<T>(task: (db: SQLiteDatabase) => Promise<T>): Promise<T> {
  const run = chain.then(() => getDatabase()).then(task);
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function withTransaction<T>(task: (db: SQLiteDatabase) => Promise<T>): Promise<T> {
  return withDatabase(async (db) => {
    const before = await totalChanges(db);
    let result!: T;
    await db.withTransactionAsync(async () => {
      result = await task(db);
    });
    const after = await totalChanges(db);
    if (after !== before) {
      bumpLibraryGeneration();
      if (afterLocalWrite != null) {
        await afterLocalWrite(db);
      }
    }
    return result;
  });
}

async function totalChanges(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ total: number }>('SELECT total_changes() AS total');
  return Number(row?.total ?? 0);
}
