import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BackLink } from '@/components/back-link';
import { ErrorView } from '@/components/error-view';
import { FilterChipBox, type FilterChip } from '@/components/filter-chip-box';
import { DeckIcon, TagIcon } from '@/components/icons';
import { LoadingView } from '@/components/loading-view';
import { PrimaryButton } from '@/components/primary-button';
import { SearchField } from '@/components/search-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { listDecks } from '@/services/decks';
import { listTags } from '@/services/tags';
import type { Deck } from '@/types/api';
import {
  commitCardListFilter,
  readCardListFilterDraft,
  readCardListFilterKind,
  type CardListFilterKind,
} from '@/utils/card-list-filter';
import { filterDecksByName } from '@/utils/decks';
import { filterTagNames, tagKey } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

const UNTAGGED_CHIP_KEY = 'missing:tags';
const UNLINKED_CHIP_KEY = 'missing:decks';

export default function CardFiltersScreen() {
  const navigation = useNavigation();
  const initial = useRef(readCardListFilterDraft()).current;
  const loadedRef = useRef(false);
  const [kind, setKind] = useState(readCardListFilterKind);
  const pickingTags = kind === 'tags';
  const [tags, setTags] = useState<string[] | null>(null);
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>(initial.tags);
  const [selectedDecks, setSelectedDecks] = useState<Deck[]>(initial.decks);
  const [untaggedOnly, setUntaggedOnly] = useState(initial.untaggedOnly);
  const [unlinkedOnly, setUnlinkedOnly] = useState(initial.unlinkedOnly);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const catalogReady = pickingTags ? tags !== null : decks !== null;

  useLayoutEffect(() => {
    navigation.setOptions({
      title: pickingTags ? 'Filtrar por etiquetas' : 'Filtrar por mazos',
      headerBackVisible: false,
      headerLeft: () => <BackLink />,
    });
  }, [navigation, pickingTags]);

  const loadCatalog = useCallback(async (mode: 'initial' | 'refresh', nextKind: CardListFilterKind) => {
    if (mode === 'initial') {
      setLoading(true);
    }

    try {
      if (nextKind === 'tags') {
        const nextTags = await listTags();
        const availableTags = new Set(nextTags.map(tagKey));
        setTags(nextTags);
        setSelectedTags((current) => current.filter((tag) => availableTags.has(tagKey(tag))));
      } else {
        const nextDecks = await listDecks();
        setDecks(nextDecks);
        setSelectedDecks((current) =>
          current.flatMap((deck) => {
            const fresh = nextDecks.find((item) => item.id === deck.id);
            return fresh ? [fresh] : [];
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
  }, []);

  useFocusEffect(
    useCallback(() => {
      const next = readCardListFilterDraft();
      const nextKind = readCardListFilterKind();
      setKind(nextKind);
      setSelectedTags(next.tags);
      setSelectedDecks(next.decks);
      setUntaggedOnly(next.untaggedOnly);
      setUnlinkedOnly(next.unlinkedOnly);
      setQuery('');
      void loadCatalog(loadedRef.current ? 'refresh' : 'initial', nextKind);
    }, [loadCatalog]),
  );

  const matchingTags = useMemo(() => filterTagNames(tags ?? [], query), [tags, query]);
  const matchingDecks = useMemo(() => filterDecksByName(decks ?? [], query), [decks, query]);
  const selectedTagKeys = useMemo(() => new Set(selectedTags.map(tagKey)), [selectedTags]);
  const selectedDeckIds = useMemo(() => new Set(selectedDecks.map((deck) => deck.id)), [selectedDecks]);
  const catalogEmpty = pickingTags ? tags !== null && tags.length === 0 : decks !== null && decks.length === 0;
  const emptyLabel = catalogEmpty
    ? pickingTags
      ? 'No hay etiquetas'
      : 'No hay mazos'
    : 'Nada coincide con la búsqueda';

  const absenceChips = useMemo<FilterChip[]>(
    () =>
      pickingTags
        ? [
            {
              key: UNTAGGED_CHIP_KEY,
              label: 'Sin etiqueta asignada',
              selected: untaggedOnly,
              accessibilityLabel: 'Sin etiqueta asignada',
              Icon: TagIcon,
            },
          ]
        : [
            {
              key: UNLINKED_CHIP_KEY,
              label: 'Sin mazos vinculados',
              selected: unlinkedOnly,
              accessibilityLabel: 'Sin mazos vinculados',
              Icon: DeckIcon,
            },
          ],
    [pickingTags, unlinkedOnly, untaggedOnly],
  );

  const chips = useMemo<FilterChip[]>(() => {
    if (pickingTags) {
      const chosenTags = selectedTags.map((tag) => ({
        key: `tag:${tagKey(tag)}`,
        label: tag,
        selected: true,
        accessibilityLabel: `Etiqueta ${tag}`,
        Icon: TagIcon,
      }));
      const otherTags = matchingTags
        .filter((tag) => !selectedTagKeys.has(tagKey(tag)))
        .map((tag) => ({
          key: `tag:${tagKey(tag)}`,
          label: tag,
          selected: false,
          accessibilityLabel: `Etiqueta ${tag}`,
          Icon: TagIcon,
        }));
      return [...chosenTags, ...otherTags];
    }

    const chosenDecks = selectedDecks.map((deck) => ({
      key: `deck:${deck.id}`,
      label: deck.name,
      selected: true,
      accessibilityLabel: `Mazo ${deck.name}`,
      Icon: DeckIcon,
    }));
    const otherDecks = matchingDecks
      .filter((deck) => !selectedDeckIds.has(deck.id))
      .map((deck) => ({
        key: `deck:${deck.id}`,
        label: deck.name,
        selected: false,
        accessibilityLabel: `Mazo ${deck.name}`,
        Icon: DeckIcon,
      }));
    return [...chosenDecks, ...otherDecks];
  }, [matchingDecks, matchingTags, pickingTags, selectedDeckIds, selectedDecks, selectedTagKeys, selectedTags]);

  const toggleUntagged = useCallback(() => {
    if (!untaggedOnly) {
      setSelectedTags([]);
    }
    setUntaggedOnly((current) => !current);
  }, [untaggedOnly]);

  const toggleUnlinked = useCallback(() => {
    if (!unlinkedOnly) {
      setSelectedDecks([]);
    }
    setUnlinkedOnly((current) => !current);
  }, [unlinkedOnly]);

  const toggleTag = useCallback(
    (key: string) => {
      setUntaggedOnly(false);
      setSelectedTags((current) => {
        if (current.some((item) => tagKey(item) === key)) {
          return current.filter((item) => tagKey(item) !== key);
        }
        const tag = (tags ?? []).find((item) => tagKey(item) === key);
        return tag ? [tag, ...current] : current;
      });
    },
    [tags],
  );

  const toggleDeck = useCallback(
    (id: string) => {
      setUnlinkedOnly(false);
      setSelectedDecks((current) => {
        if (current.some((item) => item.id === id)) {
          return current.filter((item) => item.id !== id);
        }
        const deck = (decks ?? []).find((item) => item.id === id);
        return deck ? [deck, ...current] : current;
      });
    },
    [decks],
  );

  const toggleSource = useCallback(
    (key: string) => {
      if (key === UNTAGGED_CHIP_KEY) {
        toggleUntagged();
        return;
      }
      if (key === UNLINKED_CHIP_KEY) {
        toggleUnlinked();
        return;
      }
      if (key.startsWith('tag:')) {
        toggleTag(key.slice(4));
        return;
      }
      if (key.startsWith('deck:')) {
        toggleDeck(key.slice(5));
      }
    },
    [toggleDeck, toggleTag, toggleUnlinked, toggleUntagged],
  );

  const apply = useCallback(() => {
    const draft = readCardListFilterDraft();
    commitCardListFilter(
      pickingTags
        ? {
            ...draft,
            tags: selectedTags,
            untaggedOnly,
          }
        : {
            ...draft,
            decks: selectedDecks,
            unlinkedOnly,
          },
    );
    router.back();
  }, [pickingTags, selectedDecks, selectedTags, unlinkedOnly, untaggedOnly]);

  return (
    <ThemedView style={styles.screen}>
      {loading && !catalogReady ? (
        <LoadingView />
      ) : error && !catalogReady ? (
        <ErrorView message={error} onRetry={() => void loadCatalog('initial', kind)} />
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
                <Pressable accessibilityRole="button" onPress={() => void loadCatalog('refresh', kind)}>
                  <ThemedText type="linkPrimary">Reintentar</ThemedText>
                </Pressable>
              </ThemedView>
            ) : null}
            <FilterChipBox
              fill
              chips={chips}
              leadingChips={absenceChips}
              Icon={pickingTags ? TagIcon : DeckIcon}
              emptyLabel={emptyLabel}
              onPress={toggleSource}
            />
          </View>
          <View style={styles.footer}>
            <PrimaryButton label="Seleccionar" onPress={apply} />
            <PrimaryButton label="Volver" variant="secondary" onPress={() => router.back()} />
          </View>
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
