import { useEffect, useState } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

import { useAppearancePreference } from '@/hooks/use-appearance';
import { resolveColorScheme } from '@/services/appearance';

/**
 * To support static rendering, this value needs to be re-calculated on the client side for web
 */
export function useColorScheme(): 'light' | 'dark' {
  const [hasHydrated, setHasHydrated] = useState(false);
  const system = useSystemColorScheme();
  const preference = useAppearancePreference();

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  if (!hasHydrated) {
    return 'light';
  }

  return resolveColorScheme(preference, system);
}
