import AsyncStorage from '@react-native-async-storage/async-storage';

export type CardFontSize = 'small' | 'medium' | 'large' | 'xlarge';
export type CardTextAlign = 'left' | 'center' | 'right';
export type CardVerticalAlign = 'top' | 'center';

export interface CardDisplayPreference {
  fontSize: CardFontSize;
  align: CardTextAlign;
  vertical: CardVerticalAlign;
}

export const DEFAULT_CARD_DISPLAY: CardDisplayPreference = {
  fontSize: 'medium',
  align: 'center',
  vertical: 'center',
};

export const CARD_FONT_METRICS: Record<CardFontSize, { fontSize: number; lineHeight: number }> = {
  small: { fontSize: 18, lineHeight: 26 },
  medium: { fontSize: 22, lineHeight: 32 },
  large: { fontSize: 28, lineHeight: 38 },
  xlarge: { fontSize: 34, lineHeight: 46 },
};

const STORAGE_KEY = 'engram.card-display';
const FONT_SIZES: readonly CardFontSize[] = ['small', 'medium', 'large', 'xlarge'];
const ALIGNS: readonly CardTextAlign[] = ['left', 'center', 'right'];
const VERTICALS: readonly CardVerticalAlign[] = ['top', 'center'];

let preference: CardDisplayPreference = DEFAULT_CARD_DISPLAY;
const listeners = new Set<() => void>();

export function getCardDisplayPreference(): CardDisplayPreference {
  return preference;
}

export function subscribeCardDisplay(listener: () => void): () => void {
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

function isFontSize(value: unknown): value is CardFontSize {
  return typeof value === 'string' && FONT_SIZES.includes(value as CardFontSize);
}

function isAlign(value: unknown): value is CardTextAlign {
  return typeof value === 'string' && ALIGNS.includes(value as CardTextAlign);
}

function isVertical(value: unknown): value is CardVerticalAlign {
  return typeof value === 'string' && VERTICALS.includes(value as CardVerticalAlign);
}

function parsePreference(raw: string | null): CardDisplayPreference {
  if (raw == null) {
    return DEFAULT_CARD_DISPLAY;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed == null || typeof parsed !== 'object') {
      return DEFAULT_CARD_DISPLAY;
    }
    const record = parsed as { fontSize?: unknown; align?: unknown; vertical?: unknown };
    return {
      fontSize: isFontSize(record.fontSize) ? record.fontSize : DEFAULT_CARD_DISPLAY.fontSize,
      align: isAlign(record.align) ? record.align : DEFAULT_CARD_DISPLAY.align,
      vertical: isVertical(record.vertical) ? record.vertical : DEFAULT_CARD_DISPLAY.vertical,
    };
  } catch {
    return DEFAULT_CARD_DISPLAY;
  }
}

export async function hydrateCardDisplay(): Promise<CardDisplayPreference> {
  let stored: string | null = null;
  try {
    stored = await AsyncStorage.getItem(STORAGE_KEY);
  } catch {
    stored = null;
  }
  preference = parsePreference(stored);
  emit();
  return preference;
}

export async function setCardDisplayPreference(
  next: Partial<CardDisplayPreference>,
): Promise<CardDisplayPreference> {
  const previous = preference;
  const applied: CardDisplayPreference = {
    fontSize: next.fontSize ?? preference.fontSize,
    align: next.align ?? preference.align,
    vertical: next.vertical ?? preference.vertical,
  };
  preference = applied;
  emit();
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(applied));
  } catch (error) {
    if (preference === applied) {
      preference = previous;
      emit();
    }
    throw error;
  }
  return preference;
}
