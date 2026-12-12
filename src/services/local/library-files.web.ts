import {
  isLibraryId,
  parseLibrary,
  serializeLibrary,
  type LibrarySnapshot,
} from '@/services/local/library-format';

const PREFIX = 'engram.library.';
const DECKS_SUFFIX = '.decks';
const CARDS_SUFFIX = '.cards';

/** Browser stand-in for the phone folder `libraries/<id>`. */
export function listLibraries(): string[] {
  const store = browserStorage();
  if (store == null) {
    return [];
  }
  const ids = new Set<string>();
  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index);
    if (key == null || !key.startsWith(PREFIX) || !key.endsWith(DECKS_SUFFIX)) {
      continue;
    }
    const id = key.slice(PREFIX.length, -DECKS_SUFFIX.length);
    if (isLibraryId(id) && store.getItem(cardsKey(id)) != null) {
      ids.add(id);
    }
  }
  return [...ids].sort((left, right) => left.localeCompare(right));
}

export function isCompleteLibrary(id: string): boolean {
  const store = browserStorage();
  if (store == null || !isLibraryId(id)) {
    return false;
  }
  return store.getItem(decksKey(id)) != null && store.getItem(cardsKey(id)) != null;
}

export async function readLibrary(id: string): Promise<LibrarySnapshot> {
  const store = requireStorage();
  const decks = store.getItem(decksKey(id));
  const cards = store.getItem(cardsKey(id));
  if (decks == null || cards == null) {
    throw new Error('Esa carpeta tiene que contener decks.json y flashcards.json.');
  }
  return parseLibrary(decks, cards);
}

export async function writeLibrary(id: string, snapshot: LibrarySnapshot): Promise<void> {
  const store = requireStorage();
  const files = serializeLibrary(snapshot);
  try {
    store.setItem(decksKey(id), files.decks);
    store.setItem(cardsKey(id), files.cards);
  } catch {
    throw new Error('El navegador no tiene sitio para guardar la biblioteca.');
  }
}

export async function importExternalLibrary(): Promise<{ name: string; snapshot: LibrarySnapshot }> {
  const directory = await showDirectoryPicker({ mode: 'read' });
  const decks = await readPickedFile(directory, 'decks.json');
  const cards = await readPickedFile(directory, 'flashcards.json');
  return { name: directory.name, snapshot: parseLibrary(decks, cards) };
}

export async function exportExternalLibrary(id: string): Promise<void> {
  const snapshot = await readLibrary(id);
  const files = serializeLibrary(snapshot);
  const parent = await showDirectoryPicker({ mode: 'readwrite' });
  const directory = await parent.getDirectoryHandle(id, { create: true });
  await writePickedFile(directory, 'decks.json', files.decks);
  await writePickedFile(directory, 'flashcards.json', files.cards);
}

function decksKey(id: string): string {
  return `${PREFIX}${id}${DECKS_SUFFIX}`;
}

function cardsKey(id: string): string {
  return `${PREFIX}${id}${CARDS_SUFFIX}`;
}

function browserStorage(): Storage | null {
  if (typeof localStorage === 'undefined') {
    return null;
  }
  return localStorage;
}

function requireStorage(): Storage {
  const store = browserStorage();
  if (store == null) {
    throw new Error('El navegador no puede guardar bibliotecas.');
  }
  return store;
}

async function readPickedFile(directory: WebDirectoryHandle, name: string): Promise<string> {
  try {
    const handle = await directory.getFileHandle(name);
    return await (await handle.getFile()).text();
  } catch (error) {
    if (isPickerCancel(error)) {
      throw error;
    }
    throw new Error('Esa carpeta tiene que contener decks.json y flashcards.json.');
  }
}

async function writePickedFile(directory: WebDirectoryHandle, name: string, content: string): Promise<void> {
  const handle = await directory.getFileHandle(name, { create: true });
  const writable = await handle.createWritable();
  await writable.write(content);
  await writable.close();
}

async function showDirectoryPicker(options: { mode: 'read' | 'readwrite' }): Promise<WebDirectoryHandle> {
  const picker = (globalThis as { showDirectoryPicker?: (options: { mode: 'read' | 'readwrite' }) => Promise<WebDirectoryHandle> })
    .showDirectoryPicker;
  if (picker == null) {
    throw new Error('Este navegador no puede elegir carpetas. Ábrelo en Chrome o Edge.');
  }
  try {
    return await picker(options);
  } catch (error) {
    if (isPickerCancel(error)) {
      throw error;
    }
    throw new Error('No se pudo abrir el selector de carpetas.');
  }
}

function isPickerCancel(error: unknown): boolean {
  return typeof error === 'object' && error != null && 'name' in error && error.name === 'AbortError';
}

interface WebDirectoryHandle {
  name: string;
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<WebDirectoryHandle>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<WebFileHandle>;
}

interface WebFileHandle {
  getFile(): Promise<{ text(): Promise<string> }>;
  createWritable(): Promise<{ write(content: string): Promise<void>; close(): Promise<void> }>;
}
