import AsyncStorage from '@react-native-async-storage/async-storage';

import { activateLocalLibrary } from '@/services/local/library-sync';
import { getApiBaseUrl, hydrateServerUrl } from '@/services/server-url';

export type DataMode = 'local' | 'remote';

const STORAGE_KEY = 'engram.data-mode';

let mode: DataMode = 'local';
let persist: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

export function getDataMode(): DataMode {
  return mode;
}

export function subscribeDataMode(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

export function dataModeLabel(value: DataMode): string {
  return value === 'local' ? 'Datos locales' : 'Servidor';
}

export async function hydrateDataMode(): Promise<DataMode> {
  await hydrateServerUrl();
  let stored: string | null = null;
  try {
    stored = await AsyncStorage.getItem(STORAGE_KEY);
  } catch {
    stored = null;
  }

  const remote = stored === 'remote' && getApiBaseUrl() != null;
  mode = remote ? 'remote' : 'local';
  if (stored === 'remote' && !remote) {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, 'local');
    } catch {
      // The in-memory mode is already local.
    }
  }
  if (mode === 'local') {
    await activateLocalLibrary();
  }
  emit();
  return mode;
}

export function setDataMode(next: DataMode): Promise<void> {
  if (next === 'remote' && getApiBaseUrl() == null) {
    return Promise.reject(new Error('Indica la dirección del servidor.'));
  }
  const previous = mode;
  mode = next;
  emit();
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
        emit();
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
