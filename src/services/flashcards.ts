import { getDataMode } from '@/services/data-mode';
import * as localFlashcards from '@/services/local/flashcards';
import * as remoteFlashcards from '@/services/remote/flashcards';
import type { CreateFlashcardRequest, Flashcard, PatchFlashcardRequest, UpdateFlashcardRequest } from '@/types/api';

function flashcards() {
  return getDataMode() === 'local' ? localFlashcards : remoteFlashcards;
}

export function listFlashcards(): Promise<Flashcard[]> {
  return flashcards().listFlashcards();
}

export function getFlashcard(id: string): Promise<Flashcard> {
  return flashcards().getFlashcard(id);
}

export function createFlashcard(body: CreateFlashcardRequest): Promise<Flashcard> {
  return flashcards().createFlashcard(body);
}

export function updateFlashcard(id: string, body: UpdateFlashcardRequest): Promise<Flashcard> {
  return flashcards().updateFlashcard(id, body);
}

export function patchFlashcard(id: string, body: PatchFlashcardRequest): Promise<Flashcard> {
  return flashcards().patchFlashcard(id, body);
}

export function deleteFlashcard(id: string): Promise<void> {
  return flashcards().deleteFlashcard(id);
}

export function linkFlashcard(deckId: string, flashcardId: string): Promise<void> {
  return flashcards().linkFlashcard(deckId, flashcardId);
}

export function unlinkFlashcard(deckId: string, flashcardId: string): Promise<void> {
  return flashcards().unlinkFlashcard(deckId, flashcardId);
}

export function listFlashcardsByDeck(deckId: string): Promise<Flashcard[]> {
  return flashcards().listFlashcardsByDeck(deckId);
}

export function moveFlashcard(deckId: string, flashcardId: string, position: number): Promise<Flashcard[]> {
  return flashcards().moveFlashcard(deckId, flashcardId, position);
}

export function reorderFlashcards(deckId: string, flashcardIds: string[]): Promise<Flashcard[]> {
  return flashcards().reorderFlashcards(deckId, flashcardIds);
}
