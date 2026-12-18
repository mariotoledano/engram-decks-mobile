import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import {
  isLibraryId,
  parseLibrary,
  parseLibraryPair,
  serializeLibrary,
  type LibrarySnapshot,
} from '@/services/local/library-format';

const DECKS_FILE = 'decks.json';
const CARDS_FILE = 'flashcards.json';

/** The phone keeps its own copy. Import does not stay linked to the picked file. */
export function keepsExternalFolder(): boolean {
  return false;
}

export function listLibraries(): string[] {
  const root = ensureLibrariesRoot();
  return root
    .list()
    .filter((entry): entry is File => entry instanceof File)
    .map((entry) => entry.name)
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.slice(0, -'.json'.length))
    .filter((name) => isLibraryId(name) && libraryFile(name).exists)
    .sort((left, right) => left.localeCompare(right));
}

export function isCompleteLibrary(id: string): boolean {
  return isLibraryId(id) && libraryFile(id).exists;
}

export async function migrateLegacyLibraries(): Promise<void> {
  const root = ensureLibrariesRoot();
  for (const entry of root.list()) {
    if (!(entry instanceof Directory) || !isLibraryId(entry.name)) {
      continue;
    }
    const id = entry.name;
    const target = libraryFile(id);
    const decksFile = new File(entry, DECKS_FILE);
    const cardsFile = new File(entry, CARDS_FILE);
    if (!target.exists && decksFile.exists && cardsFile.exists) {
      const snapshot = parseLibraryPair(await decksFile.text(), await cardsFile.text(), id);
      await writeTextAtomic(target, serializeLibrary(snapshot));
    }
    if (libraryFile(id).exists && decksFile.exists && cardsFile.exists) {
      decksFile.delete();
      cardsFile.delete();
      try {
        entry.delete();
      } catch {
        // A leftover file in the old folder can stay. The library now lives in the JSON file.
      }
    }
  }
}

export async function readLibrary(id: string): Promise<LibrarySnapshot> {
  await migrateLegacyLibraries();
  const file = libraryFile(id);
  if (!file.exists) {
    throw new Error(`No está la biblioteca ${id}.`);
  }
  return parseLibrary(await file.text(), id);
}

export function deleteLibraryFile(id: string): void {
  const file = libraryFile(id);
  if (file.exists) {
    file.delete();
  }
}

export async function writeLibrary(id: string, snapshot: LibrarySnapshot): Promise<void> {
  await migrateLegacyLibraries();
  const file = libraryFile(id);
  await writeTextAtomic(file, serializeLibrary({ ...snapshot, libraryName: await libraryNameFor(file, snapshot, id) }));
}

export async function importExternalLibrary(): Promise<{ name: string; snapshot: LibrarySnapshot }> {
  let picked;
  try {
    picked = await File.pickFileAsync({
      mimeTypes: ['application/json', 'text/plain', 'application/octet-stream'],
    });
  } catch (error) {
    if (isPickerCancel(error)) {
      throw error;
    }
    throw new Error('No se pudo abrir el selector de archivos.');
  }
  if (picked.canceled || picked.result == null) {
    throw pickerCancel();
  }
  const file = picked.result;
  const snapshot = parseLibrary(await file.text(), nameFromFilename(file.name));
  return { name: snapshot.libraryName, snapshot };
}

export async function exportExternalLibrary(id: string): Promise<void> {
  const snapshot = await readLibrary(id);
  await shareLibraryText(`${id}.json`, serializeLibrary(snapshot));
}

export async function shareLibraryText(filename: string, contents: string): Promise<void> {
  const safeName = filename.replace(/[\\/]/g, '_');
  const file = new File(Paths.cache, safeName);
  if (file.exists) {
    file.delete();
  }
  await file.write(contents);
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Este dispositivo no puede compartir archivos.');
  }
  await Sharing.shareAsync(file.uri, {
    dialogTitle: safeName,
  });
}

async function libraryNameFor(file: File, snapshot: LibrarySnapshot, id: string): Promise<string> {
  const provided = snapshot.libraryName.trim();
  if (provided.length > 0) {
    return provided;
  }
  if (file.exists) {
    try {
      return parseLibrary(await file.text(), id).libraryName;
    } catch {
      return id;
    }
  }
  return id;
}

function libraryFile(id: string): File {
  return new File(ensureLibrariesRoot(), `${id}.json`);
}

function ensureLibrariesRoot(): Directory {
  const root = new Directory(Paths.document, 'libraries');
  if (!root.exists) {
    root.create({ intermediates: true, idempotent: true });
  }
  return root;
}

async function writeTextAtomic(file: File, content: string): Promise<void> {
  const temporary = new File(file.parentDirectory, `${file.name}.tmp`);
  if (temporary.exists) {
    temporary.delete();
  }
  await temporary.write(content);
  await temporary.move(file, { overwrite: true });
}

function nameFromFilename(filename: string): string {
  return filename.replace(/\.json$/i, '').trim();
}

function pickerCancel(): Error {
  return Object.assign(new Error('Selección cancelada.'), { code: 'ERR_CANCELED' });
}

function isPickerCancel(error: unknown): boolean {
  if (typeof error !== 'object' || error == null) {
    return false;
  }
  const code = 'code' in error ? String(error.code) : '';
  const name = 'name' in error ? String(error.name) : '';
  if (code === 'ERR_CANCELED' || code === 'E_PICKER_CANCELLED' || name === 'AbortError') {
    return true;
  }
  const message = error instanceof Error ? error.message : '';
  return /cancel/i.test(message);
}
