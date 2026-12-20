import { getDataMode } from '@/services/data-mode';
import * as localDecks from '@/services/local/decks';
import * as remoteDecks from '@/services/remote/decks';
import type { CreateDeckRequest, Deck, PatchDeckRequest, UpdateDeckRequest } from '@/types/api';

function decks() {
  return getDataMode() === 'local' ? localDecks : remoteDecks;
}

export function listDecks(): Promise<Deck[]> {
  return decks().listDecks();
}

export function getDeck(id: string): Promise<Deck> {
  return decks().getDeck(id);
}

export function createDeck(body: CreateDeckRequest): Promise<Deck> {
  return decks().createDeck(body);
}

export function updateDeck(id: string, body: UpdateDeckRequest): Promise<Deck> {
  return decks().updateDeck(id, body);
}

export function patchDeck(id: string, body: PatchDeckRequest): Promise<Deck> {
  return decks().patchDeck(id, body);
}

export function deleteDeck(id: string): Promise<void> {
  return decks().deleteDeck(id);
}
