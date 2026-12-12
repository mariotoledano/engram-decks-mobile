import AsyncStorage from '@react-native-async-storage/async-storage';

import { activateLocalLibrary } from '@/services/local/library-sync';

export type DataMode = 'local' | 'remote';

const STORAGE_KEY = 'engram.data-mode';

let mode: DataMode = 'remote';
let persist: Promise<void> = Promise.resolve();

export function getDataMode(): DataMode {
  return mode;
}

export function dataModeLabel(value: DataMode): string {
  return value === 'local' ? 'Datos locales' : 'Servidor';
}

export async function hydrateDataMode(): Promise<DataMode> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    mode = stored === 'local' ? 'local' : 'remote';
  } catch {
    mode = 'remote';
  }
  if (mode === 'local') {
    await activateLocalLibrary();
  }
  return mode;
}

export function setDataMode(next: DataMode): Promise<void> {
  const previous = mode;
  mode = next;
  const write = persist.then(async () => {
    if (mode !== next) {
      return;
    }
    try {
      if (next === 'local') {
        await activateLocalLibrary();
      }
      if (mode !== next) {
        return;
      }
      await AsyncStorage.setItem(STORAGE_KEY, next);
    } catch (error) {
      if (mode === next) {
        mode = previous;
      }
      throw error;
    }
  });
  persist = write.then(
    () => undefined,
    () => undefined,
  );
  return write;
}
