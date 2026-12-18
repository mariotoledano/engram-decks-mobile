import AsyncStorage from '@react-native-async-storage/async-storage';

import { getDataMode, type DataMode } from '@/services/data-mode';
import type { Flashcard } from '@/types/api';

const LEGACY_STORAGE_KEY = 'engram.free-study-deck';
const PERSISTED_KEYS = [
  LEGACY_STORAGE_KEY,
  `${LEGACY_STORAGE_KEY}.local`,
  `${LEGACY_STORAGE_KEY}.remote`,
] as const;

const decks = new Map<DataMode, Flashcard[]>();
let discardedPersisted: Promise<void> | null = null;

/** Drops decks written by older versions. A free study lives only until the app process ends. */
export function discardPersistedFreeStudyDecks(): Promise<void> {
  if (discardedPersisted == null) {
    discardedPersisted = Promise.all(PERSISTED_KEYS.map((key) => AsyncStorage.removeItem(key))).then(
      () => undefined,
      () => undefined,
    );
  }
  return discardedPersisted;
}

export async function loadFreeStudyDeck(): Promise<Flashcard[] | null> {
  await discardPersistedFreeStudyDecks();
  const cards = decks.get(getDataMode());
  return cards && cards.length > 0 ? cards.slice() : null;
}

export async function saveFreeStudyDeck(cards: Flashcard[]): Promise<void> {
  await discardPersistedFreeStudyDecks();
  decks.set(getDataMode(), cards.slice());
}

export async function clearFreeStudyDeck(): Promise<void> {
  await discardPersistedFreeStudyDecks();
  decks.delete(getDataMode());
}
