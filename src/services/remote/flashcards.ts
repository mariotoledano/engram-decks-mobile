import { apiRequest } from '@/services/api-client';
import { bumpLibraryAfter } from '@/services/library-generation';
import type {
  CreateFlashcardRequest,
  Flashcard,
  PatchFlashcardRequest,
  ReorderFlashcardsRequest,
  UpdateFlashcardRequest,
} from '@/types/api';

export function listFlashcards(): Promise<Flashcard[]> {
  return apiRequest<Flashcard[]>('/api/v1/flashcards');
}

export function getFlashcard(id: string): Promise<Flashcard> {
  return apiRequest<Flashcard>(`/api/v1/flashcards/${encodeURIComponent(id)}`);
}

export function createFlashcard(body: CreateFlashcardRequest): Promise<Flashcard> {
  return bumpLibraryAfter(apiRequest<Flashcard>('/api/v1/flashcards', { method: 'POST', body }));
}

export function updateFlashcard(id: string, body: UpdateFlashcardRequest): Promise<Flashcard> {
  return bumpLibraryAfter(
    apiRequest<Flashcard>(`/api/v1/flashcards/${encodeURIComponent(id)}`, { method: 'PUT', body }),
  );
}

export function patchFlashcard(id: string, body: PatchFlashcardRequest): Promise<Flashcard> {
  return bumpLibraryAfter(
    apiRequest<Flashcard>(`/api/v1/flashcards/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  );
}

export function deleteFlashcard(id: string): Promise<void> {
  return bumpLibraryAfter(apiRequest<void>(`/api/v1/flashcards/${encodeURIComponent(id)}`, { method: 'DELETE' }));
}

export function linkFlashcard(deckId: string, flashcardId: string): Promise<void> {
  return bumpLibraryAfter(
    apiRequest<void>(
      `/api/v1/decks/${encodeURIComponent(deckId)}/flashcards/${encodeURIComponent(flashcardId)}`,
      { method: 'PUT' },
    ),
  );
}

export function unlinkFlashcard(deckId: string, flashcardId: string): Promise<void> {
  return bumpLibraryAfter(
    apiRequest<void>(
      `/api/v1/decks/${encodeURIComponent(deckId)}/flashcards/${encodeURIComponent(flashcardId)}`,
      { method: 'DELETE' },
    ),
  );
}

export function listFlashcardsByDeck(deckId: string): Promise<Flashcard[]> {
  return apiRequest<Flashcard[]>(`/api/v1/decks/${encodeURIComponent(deckId)}/flashcards`);
}

export function moveFlashcard(deckId: string, flashcardId: string, position: number): Promise<Flashcard[]> {
  return bumpLibraryAfter(
    apiRequest<Flashcard[]>(
      `/api/v1/decks/${encodeURIComponent(deckId)}/flashcards/${encodeURIComponent(flashcardId)}/position`,
      { method: 'PUT', body: { position } },
    ),
  );
}

export function reorderFlashcards(deckId: string, flashcardIds: string[]): Promise<Flashcard[]> {
  const body: ReorderFlashcardsRequest = { flashcardIds };
  return bumpLibraryAfter(
    apiRequest<Flashcard[]>(`/api/v1/decks/${encodeURIComponent(deckId)}/flashcards/order`, {
      method: 'PUT',
      body,
    }),
  );
}
