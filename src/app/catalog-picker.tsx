import { router, useNavigation } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BackLink } from '@/components/back-link';
import { ErrorView } from '@/components/error-view';
import { FilterChipBox, type FilterChip } from '@/components/filter-chip-box';
import { DeckIcon, TagIcon } from '@/components/icons';
import { LoadingView } from '@/components/loading-view';
import { NEW_TAG_CHIP_KEY, NewTagDialog, newTagChip } from '@/components/new-tag-dialog';
import { PrimaryButton } from '@/components/primary-button';
import { SearchField } from '@/components/search-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { listDecks } from '@/services/decks';
import { listTags } from '@/services/tags';
import type { Deck } from '@/types/api';
import { commitCatalogPicker, readCatalogPickerDraft, type PickedDeck } from '@/utils/catalog-picker';
import { filterDecksByNameAndDescription } from '@/utils/decks';
import { filterTagNames, findTagByKey, tagKey } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

export default function CatalogPickerScreen() {
  const navigation = useNavigation();
  const initial = useRef(readCatalogPickerDraft()).current;
  const loadedRef = useRef(false);
  const [tags, setTags] = useState<string[] | null>(null);
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>(initial.tags);
  const [selectedDecks, setSelectedDecks] = useState<PickedDeck[]>(initial.decks);
  const [draftTags, setDraftTags] = useState<string[]>(initial.tags);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [creatingTag, setCreatingTag] = useState(false);
  const pickingTags = initial.kind === 'tags';

  useLayoutEffect(() => {
    navigation.setOptions({
      title: pickingTags ? 'Etiquetas' : 'Mazos',
      headerBackVisible: false,
      headerLeft: () => <BackLink />,
    });
  }, [navigation, pickingTags]);

  const loadCatalog = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'initial') {
        setLoading(true);
      }

      try {
        if (pickingTags) {
          setTags(await listTags());
        } else {
          const nextDecks = await listDecks();
          setDecks(nextDecks);
          setSelectedDecks((current) =>
            current.map((deck) => {
              const fresh = nextDecks.find((item) => item.id === deck.id);
              return fresh ? { id: fresh.id, name: fresh.name } : deck;
            }),
          );
        }
        loadedRef.current = true;
        setError(null);
      } catch (requestError) {
        setError(requestErrorMessage(requestError));
      } finally {
        setLoading(false);
      }
    },
    [pickingTags],
  );

  useEffect(() => {
    void loadCatalog(loadedRef.current ? 'refresh' : 'initial');
  }, [loadCatalog]);

  const availableTags = useMemo(
    () => filterTagNames([...(tags ?? []), ...draftTags, ...selectedTags], ''),
    [draftTags, selectedTags, tags],
  );
  const matchingTags = useMemo(() => filterTagNames(availableTags, query), [availableTags, query]);
  const matchingDecks = useMemo(() => filterDecksByNameAndDescription(decks ?? [], query), [decks, query]);
  const catalog = pickingTags ? tags : decks;
  const emptyLabel =
    catalog !== null && catalog.length === 0
      ? pickingTags
        ? 'No hay etiquetas'
        : 'No hay mazos'
      : 'Nada coincide con la búsqueda';

  const chips = useMemo<FilterChip[]>(() => {
    if (pickingTags) {
      const selectedKeys = new Set(selectedTags.map(tagKey));
      const chosen = selectedTags.map((tag) => ({
        key: tagKey(tag),
        label: tag,
        selected: true,
        accessibilityLabel: `Etiqueta ${tag}`,
        Icon: TagIcon,
      }));
      const others = matchingTags
        .filter((tag) => !selectedKeys.has(tagKey(tag)))
        .map((tag) => ({
          key: tagKey(tag),
          label: tag,
          selected: false,
          accessibilityLabel: `Etiqueta ${tag}`,
          Icon: TagIcon,
        }));
      return [...chosen, newTagChip(), ...others];
    }

    const selectedIds = new Set(selectedDecks.map((deck) => deck.id));
    const chosen = selectedDecks.map((deck) => ({
      key: deck.id,
      label: deck.name,
      selected: true,
      accessibilityLabel: `Mazo ${deck.name}`,
      Icon: DeckIcon,
    }));
    const others = matchingDecks
      .filter((deck) => !selectedIds.has(deck.id))
      .map((deck) => ({
        key: deck.id,
        label: deck.name,
        selected: false,
        accessibilityLabel: `Mazo ${deck.name}`,
        Icon: DeckIcon,
      }));
    return [...chosen, ...others];
  }, [matchingDecks, matchingTags, pickingTags, selectedDecks, selectedTags]);

  const toggleTag = useCallback(
    (key: string) => {
      if (key === NEW_TAG_CHIP_KEY) {
        if (initial.max != null && selectedTags.length >= initial.max) {
          setNotice(`Puedes asignar como máximo ${initial.max} etiquetas.`);
          return;
        }
        setNotice(null);
        setCreatingTag(true);
        return;
      }
      const alreadySelected = selectedTags.some((tag) => tagKey(tag) === key);
      if (!alreadySelected && initial.max != null && selectedTags.length >= initial.max) {
        setNotice(`Puedes asignar como máximo ${initial.max} etiquetas.`);
        return;
      }
      setNotice(null);
      setSelectedTags((current) => {
        if (current.some((tag) => tagKey(tag) === key)) {
          return current.filter((tag) => tagKey(tag) !== key);
        }
        const tag = findTagByKey(availableTags, key);
        return tag ? [tag, ...current] : current;
      });
    },
    [availableTags, initial.max, selectedTags],
  );

  const createTag = useCallback(
    (tag: string) => {
      const key = tagKey(tag);
      const alreadySelected = selectedTags.some((item) => tagKey(item) === key);
      if (!alreadySelected && initial.max != null && selectedTags.length >= initial.max) {
        setCreatingTag(false);
        setNotice(`Puedes asignar como máximo ${initial.max} etiquetas.`);
        return;
      }
      setNotice(null);
      setDraftTags((current) => (findTagByKey(current, key) ? current : [tag, ...current]));
      setSelectedTags((current) => (current.some((item) => tagKey(item) === key) ? current : [tag, ...current]));
      setCreatingTag(false);
    },
    [initial.max, selectedTags],
  );

  const toggleDeck = useCallback(
    (id: string) => {
      setSelectedDecks((current) => {
        if (current.some((deck) => deck.id === id)) {
          return current.filter((deck) => deck.id !== id);
        }
        const deck = (decks ?? []).find((item) => item.id === id);
        return deck ? [{ id: deck.id, name: deck.name }, ...current] : current;
      });
    },
    [decks],
  );

  const toggle = useCallback(
    (key: string) => {
      if (pickingTags) {
        toggleTag(key);
        return;
      }
      toggleDeck(key);
    },
    [pickingTags, toggleDeck, toggleTag],
  );

  const apply = useCallback(() => {
    commitCatalogPicker({
      kind: initial.kind,
      session: initial.session,
      tags: selectedTags,
      decks: selectedDecks,
      max: initial.max,
    });
    router.back();
  }, [initial.kind, initial.max, initial.session, selectedDecks, selectedTags]);

  const ready = catalog !== null;

  return (
    <ThemedView style={styles.screen}>
      {loading && !ready ? (
        <LoadingView />
      ) : error && !ready ? (
        <ErrorView message={error} onRetry={() => void loadCatalog('initial')} />
      ) : (
        <>
          <View style={styles.body}>
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder={pickingTags ? 'Buscar etiquetas' : 'Buscar mazos'}
              accessibilityLabel={pickingTags ? 'Buscar etiquetas' : 'Buscar mazos'}
              clearLabel="Borrar búsqueda"
            />
            {error ? (
              <ThemedView type="backgroundElement" style={styles.banner}>
                <ThemedText>{error}</ThemedText>
                <Pressable accessibilityRole="button" onPress={() => void loadCatalog('refresh')}>
                  <ThemedText type="linkPrimary">Reintentar</ThemedText>
                </Pressable>
              </ThemedView>
            ) : null}
            <FilterChipBox
              fill
              chips={chips}
              Icon={pickingTags ? TagIcon : DeckIcon}
              emptyLabel={emptyLabel}
              onPress={toggle}
            />
          </View>
          <View style={styles.footer}>
            {notice ? <ThemedText themeColor="danger">{notice}</ThemedText> : null}
            <PrimaryButton label="Seleccionar" onPress={apply} />
            <PrimaryButton label="Volver" variant="secondary" onPress={() => router.back()} />
          </View>
          {pickingTags && creatingTag ? (
            <NewTagDialog
              visible
              existingTags={availableTags}
              onClose={() => setCreatingTag(false)}
              onCreate={createTag}
            />
          ) : null}
        </>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  body: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
  banner: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  footer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
  },
});
