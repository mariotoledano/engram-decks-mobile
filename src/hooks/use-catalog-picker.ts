import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useRef } from 'react';

import {
  openDeckPicker,
  openTagPicker,
  readCommittedCatalogPicker,
  type CatalogPickerCommit,
  type PickedDeck,
} from '@/utils/catalog-picker';

export function useCatalogPickerResult(onCommit: (result: CatalogPickerCommit) => void) {
  const session = useRef(0);
  const appliedRevision = useRef(0);
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;

  useFocusEffect(
    useCallback(() => {
      const pending = readCommittedCatalogPicker();
      if (pending == null || pending.session !== session.current || pending.revision === appliedRevision.current) {
        return;
      }
      appliedRevision.current = pending.revision;
      onCommitRef.current(pending);
    }, []),
  );

  const openTags = useCallback((tags: readonly string[], max: number | null) => {
    session.current = openTagPicker(tags, max);
    router.push('/catalog-picker' as Href);
  }, []);

  const openDecks = useCallback((decks: readonly PickedDeck[]) => {
    session.current = openDeckPicker(decks);
    router.push('/catalog-picker' as Href);
  }, []);

  return { openTags, openDecks };
}
