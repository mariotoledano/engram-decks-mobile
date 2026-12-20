import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getDatabase, setAfterLocalWrite, withDatabase, withTransaction } from '@/services/local/database';
import {
  deleteLibraryFile,
  exportExternalLibrary,
  importExternalLibrary,
  isCompleteLibrary,
  keepsExternalFolder,
  listLibraries,
  migrateLegacyLibraries,
  readLibrary,
  writeLibrary,
} from '@/services/local/library-files';
import { assertLibraryId, type LibraryCard, type LibraryDeck, type LibrarySnapshot } from '@/services/local/library-format';
import { selectDeckIdMap } from '@/services/local/read-model';
import { DEFAULT_COVER_COLOR, normalizeTags, parseStringArray } from '@/services/local/rows';
import {
  DEVICE_LIBRARY_ID,
  LEGACY_STARTER_LIBRARY_ID,
  STARTER_LIBRARY_ID,
  STARTER_LIBRARY_NAME,
  shouldReplaceLegacyStarter,
  starterLibrary,
} from '@/services/local/starter-library';

const ACTIVE_LIBRARY_KEY = 'engram.library-id';

let activeLibraryId: string | null = null;
let activeLibraryName: string | null = null;
let persistLibraries = true;
const listeners = new Set<() => void>();

export function getActiveLibraryId(): string | null {
  return activeLibraryId;
}

export function getActiveLibraryName(): string | null {
  return activeLibraryName;
}

export function subscribeActiveLibrary(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function libraryLabel(snapshotName: string, id: string): string {
  const name = snapshotName.trim();
  return name.length > 0 ? name : id;
}

export function listLibraryIds(): string[] {
  return listLibraries();
}

async function remapActiveLibraryId(fromId: string, toId: string): Promise<void> {
  if (activeLibraryId === fromId) {
    activeLibraryId = toId;
  }
  const stored = await AsyncStorage.getItem(ACTIVE_LIBRARY_KEY);
  if (stored === fromId) {
    await AsyncStorage.setItem(ACTIVE_LIBRARY_KEY, toId);
  }
}

async function migrateDefaultUniversityLibrary(): Promise<void> {
  if (isCompleteLibrary(LEGACY_STARTER_LIBRARY_ID)) {
    const snapshot = await readLibrary(LEGACY_STARTER_LIBRARY_ID);
    if (!isCompleteLibrary(STARTER_LIBRARY_ID)) {
      await writeLibrary(
        STARTER_LIBRARY_ID,
        shouldReplaceLegacyStarter(snapshot)
          ? starterLibrary()
          : { ...snapshot, libraryName: STARTER_LIBRARY_NAME },
      );
    }
    deleteLibraryFile(LEGACY_STARTER_LIBRARY_ID);
    await remapActiveLibraryId(LEGACY_STARTER_LIBRARY_ID, STARTER_LIBRARY_ID);
  }
  if (!isCompleteLibrary(STARTER_LIBRARY_ID)) {
    return;
  }
  const snapshot = await readLibrary(STARTER_LIBRARY_ID);
  if (shouldReplaceLegacyStarter(snapshot)) {
    await writeLibrary(STARTER_LIBRARY_ID, starterLibrary());
    return;
  }
  if (snapshot.libraryName.trim() !== STARTER_LIBRARY_NAME) {
    await writeLibrary(STARTER_LIBRARY_ID, { ...snapshot, libraryName: STARTER_LIBRARY_NAME });
  }
}

/** Opens SQLite, creates the university library when the phone has none, and loads the active one. */
export async function activateLocalLibrary(): Promise<void> {
  await getDatabase();
  await migrateLegacyLibraries();
  await migrateDefaultUniversityLibrary();
  const ids = listLibraries();
  if (ids.length === 0) {
    let preferred = STARTER_LIBRARY_ID;
    if (await withDatabase(hasRows)) {
      await withDatabase(async (db) => {
        await writeLibrary(DEVICE_LIBRARY_ID, await readSnapshot(db));
      });
      preferred = DEVICE_LIBRARY_ID;
    }
    if (!isCompleteLibrary(STARTER_LIBRARY_ID)) {
      await writeLibrary(STARTER_LIBRARY_ID, starterLibrary());
    }
    await openLibrary(preferred, { force: true });
    return;
  }
  const stored = activeLibraryId ?? (await AsyncStorage.getItem(ACTIVE_LIBRARY_KEY));
  const fallback = ids[0];
  if (fallback == null) {
    throw new Error('No hay bibliotecas.');
  }
  const next = stored != null && ids.includes(stored) ? stored : fallback;
  await openLibrary(next, { force: true });
}

export async function selectLibrary(id: string): Promise<void> {
  await openLibrary(id);
}

export async function createLibrary(name: string): Promise<string> {
  const id = assertLibraryId(name);
  if (isCompleteLibrary(id)) {
    throw new Error(`Ya existe la biblioteca ${id}.`);
  }
  await writeLibrary(id, { libraryName: name.trim(), decks: [], cards: [] });
  await openLibrary(id, { force: true });
  return id;
}

export async function importLibrary(): Promise<string> {
  const picked = await importExternalLibrary();
  const id = assertLibraryId(picked.name);
  if (isCompleteLibrary(id)) {
    if (!keepsExternalFolder()) {
      throw new Error(`Ya existe la biblioteca ${id}.`);
    }
    if (activeLibraryId === id) {
      await withDatabase(async (db) => {
        await writeLibrary(id, await readSnapshot(db));
      });
    } else {
      await writeLibrary(id, await readLibrary(id));
      await openLibrary(id, { force: true });
    }
    return id;
  }
  await writeLibrary(id, picked.snapshot);
  await openLibrary(id, { force: true });
  return id;
}

export async function deleteLibrary(id: string): Promise<void> {
  if (!isCompleteLibrary(id)) {
    throw new Error(`No está la biblioteca ${id}.`);
  }
  const remaining = listLibraryIds().filter((item) => item !== id);
  const next = remaining[0];
  if (next == null) {
    throw new Error('Tiene que quedar al menos una biblioteca.');
  }
  const wasActive = activeLibraryId === id;
  deleteLibraryFile(id);
  if (wasActive) {
    await selectLibrary(next);
  }
}

export async function copyLibrary(id: string): Promise<string> {
  const snapshot = await readLibrary(id);
  const baseName = snapshot.libraryName.trim() || id;
  let copyName = `${baseName} copia`;
  let copyId = assertLibraryId(copyName);
  let index = 2;
  while (isCompleteLibrary(copyId)) {
    copyName = `${baseName} copia ${index}`;
    copyId = assertLibraryId(copyName);
    index += 1;
  }
  await writeLibrary(copyId, { ...snapshot, libraryName: copyName });
  return copyId;
}

export async function renameLibrary(id: string, name: string): Promise<string> {
  const nextId = assertLibraryId(name);
  const snapshot = await readLibrary(id);
  const libraryName = name.trim();
  if (nextId === id) {
    await writeLibrary(id, { ...snapshot, libraryName });
    if (activeLibraryId === id) {
      activeLibraryName = libraryLabel(libraryName, id);
      emit();
    }
    return id;
  }
  if (isCompleteLibrary(nextId)) {
    throw new Error(`Ya existe la biblioteca ${nextId}.`);
  }
  await writeLibrary(nextId, { ...snapshot, libraryName });
  deleteLibraryFile(id);
  if (activeLibraryId === id) {
    activeLibraryId = nextId;
    activeLibraryName = libraryLabel(libraryName, nextId);
    await AsyncStorage.setItem(ACTIVE_LIBRARY_KEY, nextId);
    emit();
  }
  return nextId;
}

export async function exportLibrary(id: string): Promise<void> {
  if (!isCompleteLibrary(id)) {
    throw new Error(`No está la biblioteca ${id}.`);
  }
  await exportExternalLibrary(id);
}

export async function exportActiveLibrary(): Promise<void> {
  const id = activeLibraryId;
  if (id == null) {
    throw new Error('No hay una biblioteca activa.');
  }
  await exportLibrary(id);
}

export function isPickerCancel(error: unknown): boolean {
  if (typeof error !== 'object' || error == null) {
    return false;
  }
  const code = 'code' in error ? String(error.code) : '';
  const name = 'name' in error ? String(error.name) : '';
  if (code === 'ERR_CANCELED' || code === 'E_PICKER_CANCELLED' || name === 'AbortError') {
    return true;
  }
  const message = error instanceof Error ? error.message : '';
  return /cancel/i.test(message);
}

async function openLibrary(id: string, options?: { force?: boolean }): Promise<void> {
  if (!isCompleteLibrary(id)) {
    throw new Error(`No está la biblioteca ${id}.`);
  }
  if (!options?.force && id === activeLibraryId) {
    return;
  }
  const snapshot = await readLibrary(id);
  const previous = activeLibraryId;
  const previousName = activeLibraryName;
  activeLibraryId = id;
  activeLibraryName = libraryLabel(snapshot.libraryName, id);
  persistLibraries = false;
  try {
    await withTransaction(async (db) => {
      await replaceAll(db, snapshot);
    });
  } catch (error) {
    activeLibraryId = previous;
    activeLibraryName = previousName;
    throw error;
  } finally {
    persistLibraries = true;
  }
  await AsyncStorage.setItem(ACTIVE_LIBRARY_KEY, id);
  emit();
}

async function hasRows(db: SQLiteDatabase): Promise<boolean> {
  const decks = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM decks');
  const cards = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM flashcards');
  return Number(decks?.count ?? 0) + Number(cards?.count ?? 0) > 0;
}

async function readSnapshot(db: SQLiteDatabase): Promise<LibrarySnapshot> {
  const decks = await db.getAllAsync<StoredDeck>(
    `SELECT id, name, description, tags, cover_type, cover_value, flashcard_order, created_at, updated_at
     FROM decks
     ORDER BY rowid`,
  );
  const cards = await db.getAllAsync<StoredCard>(
    'SELECT id, front, back, tags, created_at, updated_at FROM flashcards ORDER BY rowid',
  );
  const membership = await selectDeckIdMap(db);
  return {
    libraryName: '',
    decks: decks.map(toLibraryDeck),
    cards: cards.map((card) => toLibraryCard(card, membership.get(card.id) ?? [])),
  };
}

async function replaceAll(db: SQLiteDatabase, snapshot: LibrarySnapshot): Promise<void> {
  await db.runAsync('DELETE FROM deck_flashcards');
  await db.runAsync('DELETE FROM flashcards');
  await db.runAsync('DELETE FROM decks');
  for (const deck of snapshot.decks) {
    await db.runAsync(
      `INSERT INTO decks (
        id, name, description, tags, cover_type, cover_value, flashcard_order, created_at, updated_at, last_time_studied_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      deck.id,
      deck.name,
      deck.description,
      JSON.stringify(deck.tags),
      deck.coverType,
      deck.coverValue,
      JSON.stringify(deck.flashcardOrder),
      deck.createdAt,
      deck.updatedAt,
    );
  }
  for (const card of snapshot.cards) {
    await db.runAsync(
      'INSERT INTO flashcards (id, front, back, tags, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      card.id,
      card.front,
      card.back,
      JSON.stringify(card.tags),
      card.createdAt,
      card.updatedAt,
    );
  }
  const deckIds = new Set(snapshot.decks.map((deck) => deck.id));
  for (const card of snapshot.cards) {
    for (const deckId of card.deckIds) {
      if (!deckIds.has(deckId)) {
        continue;
      }
      await db.runAsync('INSERT INTO deck_flashcards (deck_id, flashcard_id) VALUES (?, ?)', deckId, card.id);
    }
  }
}

function toLibraryDeck(row: StoredDeck): LibraryDeck {
  const coverType = row.cover_type === 'COLOR' || row.cover_type === 'IMAGE' ? row.cover_type : 'COLOR';
  const coverValue = row.cover_value.trim().length > 0 ? row.cover_value : DEFAULT_COVER_COLOR;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    tags: normalizeTags(parseStringArray(row.tags)),
    coverType,
    coverValue,
    flashcardOrder: parseStringArray(row.flashcard_order),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toLibraryCard(row: StoredCard, deckIds: string[]): LibraryCard {
  return {
    id: row.id,
    deckIds,
    front: row.front,
    back: row.back,
    tags: normalizeTags(parseStringArray(row.tags)),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

interface StoredDeck {
  id: string;
  name: string;
  description: string | null;
  tags: string;
  cover_type: string;
  cover_value: string;
  flashcard_order: string;
  created_at: string;
  updated_at: string;
}

interface StoredCard {
  id: string;
  front: string;
  back: string;
  tags: string;
  created_at: string;
  updated_at: string;
}

setAfterLocalWrite(async (db) => {
  const id = activeLibraryId;
  if (!persistLibraries || id == null) {
    return;
  }
  await writeLibrary(id, await readSnapshot(db));
});
