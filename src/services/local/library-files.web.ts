import {
  assertLibraryId,
  isLibraryId,
  parseLibrary,
  parseLibraryPair,
  serializeLibrary,
  type LibrarySnapshot,
} from '@/services/local/library-format';

const PREFIX = 'engram.library.';
const DECKS_SUFFIX = '.decks';
const CARDS_SUFFIX = '.cards';
const HANDLE_DB = 'engram-library-folders';
const HANDLE_STORE = 'files';

/** The web app can write back to a file the user imported. */
export function keepsExternalFolder(): boolean {
  return true;
}

/** Browser stand-in for the phone file `libraries/<id>.json`. */
export function listLibraries(): string[] {
  const store = browserStorage();
  if (store == null) {
    return [];
  }
  migrateStore(store);
  const ids = new Set<string>();
  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index);
    if (key == null || !key.startsWith(PREFIX) || key.endsWith(DECKS_SUFFIX) || key.endsWith(CARDS_SUFFIX)) {
      continue;
    }
    const id = key.slice(PREFIX.length);
    if (isLibraryId(id) && store.getItem(key) != null) {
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
  migrateStore(store);
  return store.getItem(libraryKey(id)) != null;
}

export async function migrateLegacyLibraries(): Promise<void> {
  const store = browserStorage();
  if (store != null) {
    migrateStore(store);
  }
}

export async function readLibrary(id: string): Promise<LibrarySnapshot> {
  const store = requireStorage();
  migrateStore(store);
  const text = store.getItem(libraryKey(id));
  if (text == null) {
    throw new Error(`No está la biblioteca ${id}.`);
  }
  return parseLibrary(text, id);
}

export async function writeLibrary(id: string, snapshot: LibrarySnapshot): Promise<void> {
  const store = requireStorage();
  migrateStore(store);
  const text = serializeLibrary({ ...snapshot, libraryName: libraryNameFor(store, id, snapshot) });
  await writeExternalFile(id, text);
  try {
    store.setItem(libraryKey(id), text);
  } catch {
    throw new Error('El navegador no tiene sitio para guardar la biblioteca.');
  }
}

export async function importExternalLibrary(): Promise<{ name: string; snapshot: LibrarySnapshot }> {
  const handle = await showOpenFilePicker();
  const file = await handle.getFile();
  const snapshot = parseLibrary(await file.text(), nameFromFilename(file.name));
  const id = assertLibraryId(snapshot.libraryName);
  const permission = await handle.requestPermission?.({ mode: 'readwrite' });
  if (permission == null || permission === 'granted') {
    await rememberFile(id, handle);
  }
  return { name: snapshot.libraryName, snapshot };
}

export async function exportExternalLibrary(id: string): Promise<void> {
  const snapshot = await readLibrary(id);
  const handle = await showSaveFilePicker(`${id}.json`);
  await writeHandle(handle, serializeLibrary(snapshot));
}

export async function shareLibraryText(filename: string, contents: string): Promise<void> {
  if (typeof document === 'undefined') {
    throw new Error('Este navegador no puede descargar archivos.');
  }
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.replace(/[\\/]/g, '_');
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function libraryNameFor(store: Storage, id: string, snapshot: LibrarySnapshot): string {
  const provided = snapshot.libraryName.trim();
  if (provided.length > 0) {
    return provided;
  }
  const existing = store.getItem(libraryKey(id));
  if (existing != null) {
    try {
      return parseLibrary(existing, id).libraryName;
    } catch {
      return id;
    }
  }
  return id;
}

function migrateStore(store: Storage): void {
  const legacyIds: string[] = [];
  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index);
    if (key == null || !key.startsWith(PREFIX) || !key.endsWith(DECKS_SUFFIX)) {
      continue;
    }
    const id = key.slice(PREFIX.length, -DECKS_SUFFIX.length);
    if (isLibraryId(id) && store.getItem(cardsKey(id)) != null) {
      legacyIds.push(id);
    }
  }
  for (const id of legacyIds) {
    if (store.getItem(libraryKey(id)) == null) {
      const decks = store.getItem(decksKey(id)) ?? '';
      const cards = store.getItem(cardsKey(id)) ?? '';
      store.setItem(libraryKey(id), serializeLibrary(parseLibraryPair(decks, cards, id)));
    }
    store.removeItem(decksKey(id));
    store.removeItem(cardsKey(id));
  }
}

export function deleteLibraryFile(id: string): void {
  const store = browserStorage();
  if (store == null) {
    return;
  }
  store.removeItem(libraryKey(id));
  store.removeItem(decksKey(id));
  store.removeItem(cardsKey(id));
}

function libraryKey(id: string): string {
  return `${PREFIX}${id}`;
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

function nameFromFilename(filename: string): string {
  return filename.replace(/\.json$/i, '').trim();
}

async function showOpenFilePicker(): Promise<WebFileHandle> {
  const picker = (
    globalThis as {
      showOpenFilePicker?: (options: {
        multiple: false;
        types: { description: string; accept: Record<string, string[]> }[];
      }) => Promise<WebFileHandle[]>;
    }
  ).showOpenFilePicker;
  if (picker == null) {
    throw new Error('Este navegador no puede elegir archivos. Ábrelo en Chrome o Edge.');
  }
  try {
    const handles = await picker({
      multiple: false,
      types: [{ description: 'Biblioteca JSON', accept: { 'application/json': ['.json'] } }],
    });
    const handle = handles[0];
    if (handle == null) {
      throw new Error('No se pudo abrir el archivo.');
    }
    return handle;
  } catch (error) {
    if (isPickerCancel(error)) {
      throw error;
    }
    throw new Error('No se pudo abrir el selector de archivos.');
  }
}

async function showSaveFilePicker(suggestedName: string): Promise<WebFileHandle> {
  const picker = (
    globalThis as {
      showSaveFilePicker?: (options: {
        suggestedName: string;
        types: { description: string; accept: Record<string, string[]> }[];
      }) => Promise<WebFileHandle>;
    }
  ).showSaveFilePicker;
  if (picker == null) {
    throw new Error('Este navegador no puede elegir archivos. Ábrelo en Chrome o Edge.');
  }
  try {
    return await picker({
      suggestedName,
      types: [{ description: 'Biblioteca JSON', accept: { 'application/json': ['.json'] } }],
    });
  } catch (error) {
    if (isPickerCancel(error)) {
      throw error;
    }
    throw new Error('No se pudo abrir el selector de archivos.');
  }
}

function isPickerCancel(error: unknown): boolean {
  return typeof error === 'object' && error != null && 'name' in error && error.name === 'AbortError';
}

async function writeExternalFile(id: string, content: string): Promise<void> {
  const handle = await rememberedFile(id);
  if (handle == null) {
    return;
  }
  await ensureWrite(handle);
  await writeHandle(handle, content);
}

async function ensureWrite(handle: WebFileHandle): Promise<void> {
  let permission = await handle.queryPermission?.({ mode: 'readwrite' });
  if (permission == null || permission === 'granted') {
    return;
  }
  permission = await handle.requestPermission?.({ mode: 'readwrite' });
  if (permission == null || permission === 'granted') {
    return;
  }
  throw new Error('El navegador ya no puede escribir en ese archivo. Vuelve a importarlo.');
}

async function writeHandle(handle: WebFileHandle, content: string): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(content);
  await writable.close();
}

async function rememberFile(id: string, handle: WebFileHandle): Promise<void> {
  await withHandleStore('readwrite', (store) => store.put(handle, id));
}

function rememberedFile(id: string): Promise<WebFileHandle | null> {
  return withHandleStore('readonly', (store) => store.get(id)).then((value) => value ?? null);
}

function withHandleStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('El navegador no puede recordar el archivo de la biblioteca.'));
      return;
    }
    const open = indexedDB.open(HANDLE_DB, 2);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(HANDLE_STORE)) {
        db.createObjectStore(HANDLE_STORE);
      }
    };
    open.onerror = () => reject(open.error ?? new Error('No se pudo abrir el almacén de archivos.'));
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction(HANDLE_STORE, mode);
      const request = run(transaction.objectStore(HANDLE_STORE));
      request.onsuccess = () => {
        db.close();
        resolve(request.result);
      };
      request.onerror = () => {
        db.close();
        reject(request.error ?? new Error('No se pudo guardar el archivo de la biblioteca.'));
      };
    };
  });
}

interface WebFileHandle {
  name: string;
  queryPermission?(descriptor: { mode: 'read' | 'readwrite' }): Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?(descriptor: { mode: 'read' | 'readwrite' }): Promise<'granted' | 'denied' | 'prompt'>;
  getFile(): Promise<{ name: string; text(): Promise<string> }>;
  createWritable(): Promise<{ write(content: string): Promise<void>; close(): Promise<void> }>;
}
