import type { Flashcard } from '@/types/api';

let staged: Flashcard[] | null = null;
let pending: Flashcard[] = [];

/** Cards from the free-study round that should open on the save screen. */
export function stageFreeStudySave(cards: Flashcard[]): void {
  staged = cards.slice();
}

export function loadStagedFreeStudySave(): Flashcard[] | null {
  return staged ? staged.slice() : null;
}

/** A card created from Guardar estudio libre, before that screen is focused again. */
export function queueFreeStudyCard(card: Flashcard): void {
  pending = [card, ...pending.filter((item) => item.id !== card.id)];
}

export function takePendingFreeStudyCards(): Flashcard[] {
  const cards = pending;
  pending = [];
  return cards;
}

export function clearPendingFreeStudyCards(): void {
  pending = [];
}
