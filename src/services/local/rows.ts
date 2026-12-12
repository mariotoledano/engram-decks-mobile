import { ApiError } from '@/services/api-client';
import type { Deck, DeckCover, DeckCoverType, Flashcard } from '@/types/api';

/** Same default as the API (`DeckCover.DEFAULT_COLOR`). */
export const DEFAULT_COVER_COLOR = '#C4622D';

export interface DeckRow {
  id: string;
  name: string;
  description: string | null;
  tags: string;
  cover_type: string;
  cover_value: string;
  flashcard_order: string;
  created_at: string;
  updated_at: string;
  last_time_studied_at: string | null;
  card_count: number;
}

export interface FlashcardRow {
  id: string;
  front: string;
  back: string;
  tags: string;
  created_at: string;
  updated_at: string;
}

/** 12-byte id, same shape as a MongoDB ObjectId, so a library file can store it as `$oid`. */
export function createId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let id = '';
  for (const byte of bytes) {
    id += byte.toString(16).padStart(2, '0');
  }
  return id;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function notFound(message: string): ApiError {
  return new ApiError(message, 404);
}

export function badRequest(message: string): ApiError {
  return new ApiError(message, 400);
}

export function assertNotBlank(value: string | undefined, message: string): void {
  if (value == null || value.trim().length === 0) {
    throw badRequest(message);
  }
}

export function compareText(left: string, right: string): number {
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
}

export function normalizeTags(tags: readonly string[] | undefined): string[] {
  if (tags == null || tags.length === 0) {
    return [];
  }
  const unique = new Set<string>();
  for (const tag of tags) {
    const normalized = tag.trim().toLowerCase();
    if (normalized.length > 0) {
      unique.add(normalized);
    }
  }
  return [...unique].sort(compareText);
}

export function parseStringArray(raw: string | null): string[] {
  if (raw == null || raw.length === 0) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

export function resolveCover(cover: DeckCover | undefined): { type: DeckCoverType; value: string } {
  if (cover == null) {
    return { type: 'COLOR', value: DEFAULT_COVER_COLOR };
  }
  if (cover.type !== 'COLOR' && cover.type !== 'IMAGE') {
    throw badRequest('Cover type must not be null');
  }
  if (cover.value.trim().length === 0) {
    throw badRequest('Cover value must not be blank');
  }
  return { type: cover.type, value: cover.value.trim() };
}

export function toDeck(row: DeckRow): Deck {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    tags: normalizeTags(parseStringArray(row.tags)),
    cover: toCover(row),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastTimeStudiedAt: row.last_time_studied_at ?? undefined,
    cardCount: Number(row.card_count ?? 0),
  };
}

export function toFlashcard(row: FlashcardRow, deckIds: string[], position: number | null = null): Flashcard {
  return {
    id: row.id,
    deckIds,
    front: row.front,
    back: row.back,
    tags: normalizeTags(parseStringArray(row.tags)),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    position,
  };
}

function toCover(row: DeckRow): DeckCover {
  if ((row.cover_type === 'COLOR' || row.cover_type === 'IMAGE') && row.cover_value.trim().length > 0) {
    return { type: row.cover_type, value: row.cover_value };
  }
  return { type: 'COLOR', value: DEFAULT_COVER_COLOR };
}

export function sameOrder(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

/** Keeps stored ids that still belong to the deck, then appends missing cards by creation time. */
export function reconcileOrder(order: readonly string[], members: readonly FlashcardRow[]): string[] {
  const byId = new Map<string, FlashcardRow>();
  for (const member of members) {
    if (!byId.has(member.id)) {
      byId.set(member.id, member);
    }
  }

  const reconciled: string[] = [];
  for (const id of order) {
    if (byId.has(id) && !reconciled.includes(id)) {
      reconciled.push(id);
    }
  }

  const missing = members
    .filter((member) => !reconciled.includes(member.id))
    .slice()
    .sort((left, right) => {
      const created = compareText(left.created_at, right.created_at);
      return created !== 0 ? created : compareText(left.id, right.id);
    });
  for (const member of missing) {
    reconciled.push(member.id);
  }
  return reconciled;
}

export function requirePermutation(flashcardIds: readonly string[] | undefined, memberIds: readonly string[]): string[] {
  if (flashcardIds == null) {
    throw badRequest('Flashcard ids are required');
  }
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const id of flashcardIds) {
    if (id.trim().length === 0) {
      throw badRequest('Flashcard id must not be blank');
    }
    if (seen.has(id)) {
      throw badRequest('Flashcard order must list every card in the deck exactly once');
    }
    seen.add(id);
    unique.push(id);
  }
  if (unique.length !== memberIds.length || memberIds.some((id) => !seen.has(id))) {
    throw badRequest('Flashcard order must list every card in the deck exactly once');
  }
  return unique;
}
