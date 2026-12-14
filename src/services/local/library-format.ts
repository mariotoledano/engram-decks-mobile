import { compareText, DEFAULT_COVER_COLOR, normalizeTags } from '@/services/local/rows';
import type { DeckCoverType } from '@/types/api';

export interface LibraryDeck {
  id: string;
  name: string;
  description: string | null;
  tags: string[];
  coverType: DeckCoverType;
  coverValue: string;
  flashcardOrder: string[];
  createdAt: string;
  updatedAt: string;
  lastTimeStudiedAt: string | null;
}

export interface LibraryCard {
  id: string;
  deckIds: string[];
  front: string;
  back: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface LibrarySnapshot {
  libraryName: string;
  decks: LibraryDeck[];
  cards: LibraryCard[];
}

const MAX_LIBRARY_ID_LENGTH = 48;

export function libraryIdFromName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function assertLibraryId(name: string): string {
  const id = libraryIdFromName(name);
  if (id.length === 0) {
    throw new Error('El nombre tiene que incluir una letra o un número.');
  }
  if (id.length > MAX_LIBRARY_ID_LENGTH) {
    throw new Error('El nombre es demasiado largo.');
  }
  return id;
}

export function isLibraryId(id: string): boolean {
  return id.length > 0 && id.length <= MAX_LIBRARY_ID_LENGTH && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
}

export function parseLibrary(text: string, fallbackName = ''): LibrarySnapshot {
  const trimmed = text.replace(/^\uFEFF/, '').trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed) as unknown;
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.decks) || !Array.isArray(parsed.flashcards)) {
    throw new Error('El archivo tiene que incluir libraryName, decks y flashcards.');
  }
  return linkLibrary(readLibraryName(parsed.libraryName, fallbackName), parsed.decks, parsed.flashcards);
}

/** Reads a library that is still stored as the old decks.json and flashcards.json pair. */
export function parseLibraryPair(decksText: string, cardsText: string, libraryName: string): LibrarySnapshot {
  return linkLibrary(
    libraryName,
    parseDocuments(decksText, 'los mazos'),
    parseDocuments(cardsText, 'las tarjetas'),
  );
}

export function serializeLibrary(snapshot: LibrarySnapshot): string {
  return `${JSON.stringify(
    {
      libraryName: snapshot.libraryName,
      decks: snapshot.decks.map(deckDocument),
      flashcards: snapshot.cards.map(cardDocument),
    },
    null,
    2,
  )}\n`;
}

function linkLibrary(libraryName: string, deckValues: readonly unknown[], cardValues: readonly unknown[]): LibrarySnapshot {
  const decks = deckValues.map(parseDeck);
  const cards = cardValues.map(parseCard);
  rememberIds(decks.map((deck) => deck.id), 'los mazos');
  rememberIds(cards.map((card) => card.id), 'las tarjetas');
  const deckIds = new Set(decks.map((deck) => deck.id));
  const linkedCards = cards.map((card) => ({
    ...card,
    deckIds: card.deckIds.filter((id) => deckIds.has(id)),
  }));
  return {
    libraryName,
    decks: decks.map((deck) => ({ ...deck, flashcardOrder: orderFor(deck, linkedCards) })),
    cards: linkedCards,
  };
}

function orderFor(deck: LibraryDeck, cards: readonly LibraryCard[]): string[] {
  const members = cards.filter((card) => card.deckIds.includes(deck.id));
  const memberIds = new Set(members.map((card) => card.id));
  const order: string[] = [];
  for (const id of deck.flashcardOrder) {
    if (memberIds.has(id) && !order.includes(id)) {
      order.push(id);
    }
  }
  const seen = new Set(order);
  const missing = members
    .filter((card) => !seen.has(card.id))
    .slice()
    .sort((left, right) => {
      const created = compareText(left.createdAt, right.createdAt);
      return created !== 0 ? created : compareText(left.id, right.id);
    });
  for (const card of missing) {
    order.push(card.id);
  }
  return order;
}

function parseDeck(value: unknown): LibraryDeck {
  const document = requireDocument(value, 'Un mazo');
  const timestamp = new Date().toISOString();
  const createdAt = readDate(document.createdAt) ?? timestamp;
  return {
    id: readDocumentId(document),
    name: readRequiredText(document.name, 'A un mazo le falta el nombre.'),
    description: readOptionalText(document.description),
    tags: readTags(document.tags),
    ...readCover(document.cover),
    flashcardOrder: readIdList(document.flashcardOrder, 'flashcardOrder'),
    createdAt,
    updatedAt: readDate(document.updatedAt) ?? createdAt,
    lastTimeStudiedAt: readDate(document.lastTimeStudiedAt),
  };
}

function parseCard(value: unknown): LibraryCard {
  const document = requireDocument(value, 'Una tarjeta');
  const timestamp = new Date().toISOString();
  const createdAt = readDate(document.createdAt) ?? timestamp;
  return {
    id: readDocumentId(document),
    deckIds: readIdList(document.deckIds, 'deckIds'),
    front: readRequiredText(document.front, 'A una tarjeta le falta el anverso.'),
    back: readRequiredText(document.back, 'A una tarjeta le falta el reverso.'),
    tags: readTags(document.tags),
    createdAt,
    updatedAt: readDate(document.updatedAt) ?? createdAt,
  };
}

function deckDocument(deck: LibraryDeck): Record<string, unknown> {
  return {
    id: deck.id,
    name: deck.name,
    description: deck.description,
    tags: deck.tags,
    cover: { type: deck.coverType, value: deck.coverValue },
    flashcardOrder: deck.flashcardOrder,
    createdAt: deck.createdAt,
    updatedAt: deck.updatedAt,
    lastTimeStudiedAt: deck.lastTimeStudiedAt,
  };
}

function cardDocument(card: LibraryCard): Record<string, unknown> {
  return {
    id: card.id,
    deckIds: card.deckIds,
    front: card.front,
    back: card.back,
    tags: card.tags,
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
  };
}

function parseDocuments(text: string, label: string): unknown[] {
  const trimmed = text.replace(/^\uFEFF/, '').trim();
  if (trimmed.length === 0) {
    return [];
  }
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (Array.isArray(parsed)) {
      return parsed;
    }
    if (isRecord(parsed)) {
      return [parsed];
    }
    throw new Error(`${label} tiene que ser una lista de documentos.`);
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  }
  try {
    return trimmed
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0)
      .map((line) => {
        const parsed = JSON.parse(line) as unknown;
        if (!isRecord(parsed)) {
          throw new Error(`${label} tiene que ser una lista de documentos.`);
        }
        return parsed;
      });
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`${label} no es un JSON válido.`);
    }
    throw error;
  }
}

function readLibraryName(value: unknown, fallbackName: string): string {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  if (value != null && typeof value !== 'string') {
    throw new Error('El nombre de la biblioteca tiene que ser texto.');
  }
  const fallback = fallbackName.trim();
  if (fallback.length === 0) {
    throw new Error('A la biblioteca le falta el nombre.');
  }
  return fallback;
}

function requireDocument(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`${label} tiene que ser un documento.`);
  }
  return value;
}

function rememberIds(ids: readonly string[], label: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) {
      throw new Error(`Hay un id repetido en ${label}: ${id}.`);
    }
    seen.add(id);
  }
}

function readDocumentId(document: Record<string, unknown>): string {
  if (document.id != null) {
    return readId(document.id);
  }
  if (document._id != null) {
    return readId(document._id);
  }
  throw new Error('A un documento le falta el id.');
}

function readId(value: unknown): string {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  if (isRecord(value) && typeof value.$oid === 'string' && value.$oid.trim().length > 0) {
    return value.$oid.trim().toLowerCase();
  }
  throw new Error('A un documento le falta el id.');
}

function readDate(value: unknown): string | null {
  if (value == null) {
    return null;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  if (!isRecord(value)) {
    throw new Error('Una fecha no tiene el formato de MongoDB.');
  }
  const date = value.$date;
  if (typeof date === 'string' && date.trim().length > 0) {
    return date.trim();
  }
  if (typeof date === 'number' && Number.isFinite(date)) {
    return new Date(date).toISOString();
  }
  if (isRecord(date) && typeof date.$numberLong === 'string' && Number.isFinite(Number(date.$numberLong))) {
    return new Date(Number(date.$numberLong)).toISOString();
  }
  throw new Error('Una fecha no tiene el formato de MongoDB.');
}

function readRequiredText(value: unknown, message: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(message);
  }
  return value.trim();
}

function readOptionalText(value: unknown): string | null {
  if (value == null) {
    return null;
  }
  if (typeof value !== 'string') {
    throw new Error('La descripción de un mazo tiene que ser texto.');
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function readTags(value: unknown): string[] {
  if (value == null) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new Error('Las etiquetas tienen que ser una lista.');
  }
  const tags: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      throw new Error('Las etiquetas tienen que ser texto.');
    }
    tags.push(item);
  }
  return normalizeTags(tags);
}

function readIdList(value: unknown, label: string): string[] {
  if (value == null) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new Error(`${label} tiene que ser una lista.`);
  }
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string' || item.trim().length === 0) {
      throw new Error(`${label} solo puede contener texto.`);
    }
    const id = item.trim();
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    ids.push(id);
  }
  return ids;
}

function readCover(value: unknown): { coverType: DeckCoverType; coverValue: string } {
  if (value == null) {
    return { coverType: 'COLOR', coverValue: DEFAULT_COVER_COLOR };
  }
  if (!isRecord(value)) {
    throw new Error('La portada de un mazo no es válida.');
  }
  const type = value.type;
  const coverValue = value.value;
  if ((type !== 'COLOR' && type !== 'IMAGE') || typeof coverValue !== 'string' || coverValue.trim().length === 0) {
    throw new Error('La portada de un mazo no es válida.');
  }
  return { coverType: type, coverValue: coverValue.trim() };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value != null && !Array.isArray(value);
}
