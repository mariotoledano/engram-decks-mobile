import type { Deck } from '@/types/api';

export type CardListFilterKind = 'tags' | 'decks';

export interface CardListFilter {
  tags: string[];
  decks: Deck[];
  untaggedOnly: boolean;
  unlinkedOnly: boolean;
}

const EMPTY: CardListFilter = {
  tags: [],
  decks: [],
  untaggedOnly: false,
  unlinkedOnly: false,
};

let draft: CardListFilter = EMPTY;
let draftKind: CardListFilterKind = 'tags';
let revision = 0;
let committed: { revision: number; filter: CardListFilter } | null = null;

function copyFilter(filter: CardListFilter): CardListFilter {
  return {
    tags: [...filter.tags],
    decks: filter.decks.map((deck) => ({ ...deck })),
    untaggedOnly: filter.untaggedOnly,
    unlinkedOnly: filter.unlinkedOnly,
  };
}

export function openCardListFilter(current: CardListFilter, kind: CardListFilterKind): void {
  draft = copyFilter(current);
  draftKind = kind;
}

export function readCardListFilterDraft(): CardListFilter {
  return copyFilter(draft);
}

export function readCardListFilterKind(): CardListFilterKind {
  return draftKind;
}

export function commitCardListFilter(next: CardListFilter): number {
  revision += 1;
  committed = { revision, filter: copyFilter(next) };
  return revision;
}

export function readCommittedCardListFilter(): { revision: number; filter: CardListFilter } | null {
  if (committed == null) {
    return null;
  }
  return { revision: committed.revision, filter: copyFilter(committed.filter) };
}
