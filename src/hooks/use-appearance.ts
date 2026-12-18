import { useSyncExternalStore } from 'react';

import { getAppearancePreference, subscribeAppearance, type AppearancePreference } from '@/services/appearance';

export function useAppearancePreference(): AppearancePreference {
  return useSyncExternalStore(subscribeAppearance, getAppearancePreference, getAppearancePreference);
}
