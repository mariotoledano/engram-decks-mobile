import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, type ColorSchemeName } from 'react-native';

export type AppearancePreference = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'engram.appearance';

let preference: AppearancePreference = 'system';
const listeners = new Set<() => void>();

export function getAppearancePreference(): AppearancePreference {
  return preference;
}

export function subscribeAppearance(listener: () => void): () => void {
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

export function resolveColorScheme(
  value: AppearancePreference,
  system: ColorSchemeName | null | undefined,
): 'light' | 'dark' {
  if (value === 'light' || value === 'dark') {
    return value;
  }
  return system === 'dark' ? 'dark' : 'light';
}

function applyNativeOverride(value: AppearancePreference) {
  if (typeof Appearance.setColorScheme !== 'function') {
    return;
  }
  Appearance.setColorScheme(value === 'system' ? 'unspecified' : value);
}

export async function hydrateAppearance(): Promise<AppearancePreference> {
  let stored: string | null = null;
  try {
    stored = await AsyncStorage.getItem(STORAGE_KEY);
  } catch {
    stored = null;
  }
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    preference = stored;
  }
  applyNativeOverride(preference);
  emit();
  return preference;
}

export async function setAppearancePreference(next: AppearancePreference): Promise<void> {
  const previous = preference;
  preference = next;
  applyNativeOverride(next);
  emit();
  try {
    await AsyncStorage.setItem(STORAGE_KEY, next);
  } catch (error) {
    if (preference === next) {
      preference = previous;
      applyNativeOverride(previous);
      emit();
    }
    throw error;
  }
}
