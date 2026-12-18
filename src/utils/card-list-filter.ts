import type { Deck } from '@/types/api';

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

export function openCardListFilter(current: CardListFilter): void {
  draft = copyFilter(current);
}

export function readCardListFilterDraft(): CardListFilter {
  return copyFilter(draft);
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
