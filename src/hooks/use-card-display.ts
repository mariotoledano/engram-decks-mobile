import { useSyncExternalStore } from 'react';

import {
  getCardDisplayPreference,
  subscribeCardDisplay,
  type CardDisplayPreference,
} from '@/services/card-display';

export function useCardDisplayPreference(): CardDisplayPreference {
  return useSyncExternalStore(subscribeCardDisplay, getCardDisplayPreference, getCardDisplayPreference);
}
