import type { LibrarySnapshot } from '@/services/local/library-format';
import { STARTER_CARDS, STARTER_DECKS } from '@/services/local/starter-library-data';

export const STARTER_LIBRARY_ID = 'biblioteca-mazos-universidad';
export const STARTER_LIBRARY_NAME = 'Biblioteca Universidad';

/** Previous default library id, kept so an existing Starter file can be renamed. */
export const LEGACY_STARTER_LIBRARY_ID = 'starter';

/** Snapshot of local decks that already existed before libraries were introduced. */
export const DEVICE_LIBRARY_ID = 'device';

const LEGACY_STARTER_DECK_IDS = new Set([
  '674a1b000000000000000001',
  '674a1b000000000000000002',
]);

/** First library on a phone that has none yet: university decks across several subjects. */
export function starterLibrary(): LibrarySnapshot {
  return {
    libraryName: STARTER_LIBRARY_NAME,
    decks: STARTER_DECKS,
    cards: STARTER_CARDS,
  };
}

/** True when the library still contains the original Saludos or Repaso decks. */
export function shouldReplaceLegacyStarter(snapshot: LibrarySnapshot): boolean {
  return snapshot.decks.some((deck) => LEGACY_STARTER_DECK_IDS.has(deck.id));
}
