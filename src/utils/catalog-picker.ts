import { tagKey } from '@/utils/flashcards';

export interface PickedDeck {
  id: string;
  name: string;
}

export interface CatalogPickerDraft {
  kind: 'tags' | 'decks';
  session: number;
  tags: string[];
  decks: PickedDeck[];
  max: number | null;
}

export interface CatalogPickerCommit extends CatalogPickerDraft {
  revision: number;
}

const EMPTY: CatalogPickerDraft = {
  kind: 'tags',
  session: 0,
  tags: [],
  decks: [],
  max: null,
};

let sessionCounter = 0;
let draft: CatalogPickerDraft = EMPTY;
let revision = 0;
let committed: CatalogPickerCommit | null = null;

function uniqueTags(tags: readonly string[]): string[] {
  const seen = new Set<string>();
  const next: string[] = [];
  for (const tag of tags) {
    const trimmed = tag.trim();
    const key = tagKey(trimmed);
    if (key.length === 0 || seen.has(key)) {
      continue;
    }
    seen.add(key);
    next.push(trimmed);
  }
  return next;
}

function copyDecks(decks: readonly PickedDeck[]): PickedDeck[] {
  return decks.map((deck) => ({ id: deck.id, name: deck.name }));
}

function copyDraft(source: CatalogPickerDraft): CatalogPickerDraft {
  return {
    kind: source.kind,
    session: source.session,
    tags: [...source.tags],
    decks: copyDecks(source.decks),
    max: source.max,
  };
}

export function openTagPicker(tags: readonly string[], max: number | null): number {
  sessionCounter += 1;
  draft = {
    kind: 'tags',
    session: sessionCounter,
    tags: uniqueTags(tags),
    decks: [],
    max,
  };
  return sessionCounter;
}

export function openDeckPicker(decks: readonly PickedDeck[]): number {
  sessionCounter += 1;
  draft = {
    kind: 'decks',
    session: sessionCounter,
    tags: [],
    decks: copyDecks(decks),
    max: null,
  };
  return sessionCounter;
}

export function readCatalogPickerDraft(): CatalogPickerDraft {
  return copyDraft(draft);
}

export function commitCatalogPicker(next: CatalogPickerDraft): number {
  revision += 1;
  committed = { ...copyDraft(next), revision };
  return revision;
}

export function readCommittedCatalogPicker(): CatalogPickerCommit | null {
  if (committed == null) {
    return null;
  }
  return { ...copyDraft(committed), revision: committed.revision };
}
