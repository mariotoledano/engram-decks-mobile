import { Directory, File, Paths } from 'expo-file-system';

import {
  isLibraryId,
  parseLibrary,
  serializeLibrary,
  type LibrarySnapshot,
} from '@/services/local/library-format';

const DECKS_FILE = 'decks.json';
const CARDS_FILE = 'flashcards.json';

export function listLibraries(): string[] {
  const root = ensureLibrariesRoot();
  return root
    .list()
    .filter((entry): entry is Directory => entry instanceof Directory)
    .map((entry) => entry.name)
    .filter((name) => isLibraryId(name) && isCompleteLibrary(name))
    .sort((left, right) => left.localeCompare(right));
}

export function isCompleteLibrary(id: string): boolean {
  if (!isLibraryId(id)) {
    return false;
  }
  const directory = libraryFolder(id);
  return directory.exists && new File(directory, DECKS_FILE).exists && new File(directory, CARDS_FILE).exists;
}

export async function readLibrary(id: string): Promise<LibrarySnapshot> {
  return readLibraryDirectory(libraryFolder(id));
}

export async function readLibraryDirectory(directory: Directory): Promise<LibrarySnapshot> {
  const decksFile = new File(directory, DECKS_FILE);
  const cardsFile = new File(directory, CARDS_FILE);
  if (!decksFile.exists || !cardsFile.exists) {
    throw new Error('Esa carpeta tiene que contener decks.json y flashcards.json.');
  }
  return parseLibrary(await decksFile.text(), await cardsFile.text());
}

export async function writeLibrary(id: string, snapshot: LibrarySnapshot): Promise<void> {
  const directory = ensureLibraryDirectory(id);
  const files = serializeLibrary(snapshot);
  await writeTextAtomic(directory, DECKS_FILE, files.decks);
  await writeTextAtomic(directory, CARDS_FILE, files.cards);
}

export async function importExternalLibrary(): Promise<{ name: string; snapshot: LibrarySnapshot }> {
  const picked = await pickDirectory();
  return { name: picked.name, snapshot: await readLibraryDirectory(picked) };
}

export async function exportExternalLibrary(id: string): Promise<void> {
  const picked = await pickDirectory();
  const destination = new Directory(picked, id);
  await copyLibraryFiles(libraryFolder(id), destination);
}

async function pickDirectory(): Promise<Directory> {
  try {
    return await Directory.pickDirectoryAsync();
  } catch (error) {
    if (isPickerCancel(error)) {
      throw error;
    }
    throw new Error('No se pudo abrir el selector de carpetas.');
  }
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

async function copyLibraryFiles(source: Directory, destination: Directory): Promise<void> {
  if (!destination.exists) {
    destination.create({ idempotent: true });
  }
  await writeText(destination, DECKS_FILE, await new File(source, DECKS_FILE).text());
  await writeText(destination, CARDS_FILE, await new File(source, CARDS_FILE).text());
}

function libraryFolder(id: string): Directory {
  return new Directory(ensureLibrariesRoot(), id);
}

function ensureLibraryDirectory(id: string): Directory {
  const directory = libraryFolder(id);
  if (!directory.exists) {
    directory.create();
  }
  return directory;
}

function ensureLibrariesRoot(): Directory {
  const root = new Directory(Paths.document, 'libraries');
  if (!root.exists) {
    root.create({ intermediates: true, idempotent: true });
  }
  return root;
}

async function writeTextAtomic(directory: Directory, name: string, content: string): Promise<void> {
  const temporary = new File(directory, `${name}.tmp`);
  if (temporary.exists) {
    temporary.delete();
  }
  await temporary.write(content);
  await temporary.move(new File(directory, name), { overwrite: true });
}

async function writeText(directory: Directory, name: string, content: string): Promise<void> {
  await new File(directory, name).write(content);
}
