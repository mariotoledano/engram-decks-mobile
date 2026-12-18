import { getDataMode, type DataMode } from '@/services/data-mode';
import { withDatabase } from '@/services/local/database';
import { selectCardLibrary } from '@/services/local/read-model';
import { libraryGeneration } from '@/services/library-generation';
import type { Deck, Flashcard } from '@/types/api';
import { compareFlashcardsByRecent, tagsFromFlashcards } from '@/utils/flashcards';

export interface CardCatalog {
  cards: Flashcard[];
  tags: string[];
  decks: Deck[];
  generation: number;
  mode: DataMode;
}

/** One SQLite pass: every card, deck names, and tags taken from those cards. */
export function loadLocalCardCatalog(): Promise<CardCatalog> {
  const mode = getDataMode();
  return withDatabase(async (db) => {
    const generation = libraryGeneration();
    const loaded = await selectCardLibrary(db);
    const cards = [...loaded.cards].sort(compareFlashcardsByRecent);
    return {
      cards,
      tags: tagsFromFlashcards(cards),
      decks: loaded.decks,
      generation,
      mode,
    };
  });
}
