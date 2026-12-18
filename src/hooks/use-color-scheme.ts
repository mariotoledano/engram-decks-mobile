import { useColorScheme as useSystemColorScheme } from 'react-native';

import { useAppearancePreference } from '@/hooks/use-appearance';
import { resolveColorScheme } from '@/services/appearance';

export function useColorScheme(): 'light' | 'dark' {
  const system = useSystemColorScheme();
  const preference = useAppearancePreference();
  return resolveColorScheme(preference, system);
}
