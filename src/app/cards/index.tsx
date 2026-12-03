import { router, useFocusEffect, useNavigation, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { CardModeSwitch, type CardMode } from '@/components/card-mode-switch';
import { AddChipButton, ChipPicker } from '@/components/chip-picker';
import { ErrorView } from '@/components/error-view';
import { FilterChipButton, type FilterChip } from '@/components/filter-chip-box';
import { FlashcardRow } from '@/components/flashcard-row';
import { IconButton } from '@/components/icon-button';
import { DeckIcon, PlusIcon, TagIcon } from '@/components/icons';
import { ConfirmDeleteDialog, ListActionBar } from '@/components/list-action-bar';
import { PrimaryButton } from '@/components/primary-button';
import { TagAssignScreen } from '@/components/tag-assign-screen';
import { LoadingView } from '@/components/loading-view';
import { SCROLL_TOP_OFFSET, ScrollToTopButton } from '@/components/scroll-to-top-button';
import { SearchField } from '@/components/search-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePinnedSelectionList } from '@/hooks/use-pinned-selection-list';
import { useTheme } from '@/hooks/use-theme';
import { listDecks } from '@/services/decks';
import { deleteFlashcard, listFlashcards, patchFlashcard } from '@/services/flashcards';
import { listTags } from '@/services/tags';
import type { Deck, Flashcard } from '@/types/api';
import { saveTagAdditions, saveTagRemovals, tagLimitMessage } from '@/utils/assign-tags';
import { filterDecksByName, normalizeSearchText } from '@/utils/decks';
import {
  filterFlashcardsByDecks,
  filterFlashcardsByTags,
  filterFlashcardsWithoutDecks,
  filterFlashcardsWithoutTags,
  filterTagNames,
  searchFlashcards,
  tagKey,
} from '@/utils/flashcards';
import { EMPTY_SELECTION, includeSelected } from '@/utils/pinned-selection';
import { requestErrorMessage } from '@/utils/request-feedback';

const UNTAGGED_CHIP_KEY = 'missing:tags';
const UNLINKED_CHIP_KEY = 'missing:decks';

function resultLabel(count: number): string {
  return count === 1 ? '1 tarjeta' : `${count} tarjetas`;
}

function cardQuote(front: string): string {
  const compact = front.replace(/\s+/g, ' ').trim();
  if (compact.length === 0) {
    return 'esta tarjeta';
  }
  if (compact.length <= 80) {
    return compact;
  }
  return `${compact.slice(0, 79)}…`;
}

function deleteCardCopy(fronts: readonly string[]): { title: string; message: string } {
  if (fronts.length === 1) {
    return {
      title: 'Borrar tarjeta',
      message: `¿Seguro que quieres borrar «${cardQuote(fronts[0] ?? '')}»? Se borra la tarjeta y los mazos se conservan.`,
    };
  }
  return {
    title: 'Borrar tarjetas',
    message: `¿Seguro que quieres borrar ${fronts.length} tarjetas? Se borran las tarjetas y los mazos se conservan.`,
  };
}

function sourceSearchRank(label: string, query: string): number {
  const tokens = normalizeSearchText(query)
    .split(' ')
    .filter((token) => token.length > 0);
  if (tokens.length === 0) {
    return 0;
  }

  const normalized = normalizeSearchText(label);
  let rank = 0;
  for (const token of tokens) {
    const index = normalized.indexOf(token);
    if (index < 0) {
      return Number.MAX_SAFE_INTEGER;
    }
    const atWordStart = index === 0 || normalized.charAt(index - 1) === ' ';
    const tokenRank = index === 0 ? 0 : atWordStart ? 1_000 + index : 2_000 + index;
    if (tokenRank > rank) {
      rank = tokenRank;
    }
  }
  return rank;
}

function compareSourceChips(left: FilterChip, right: FilterChip, query: string): number {
  const bySearch = sourceSearchRank(left.label, query) - sourceSearchRank(right.label, query);
  if (bySearch !== 0) {
    return bySearch;
  }
  return left.label.localeCompare(right.label, 'es');
}

export default function CardsScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const cardsRef = useRef<Flashcard[] | null>(null);
  const [cards, setCards] = useState<Flashcard[] | null>(null);
  const [tags, setTags] = useState<string[] | null>(null);
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedDecks, setSelectedDecks] = useState<Deck[]>([]);
  const [untaggedOnly, setUntaggedOnly] = useState(false);
  const [unlinkedOnly, setUnlinkedOnly] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [query, setQuery] = useState('');
  const [sourceQuery, setSourceQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mode, setMode] = useState<CardMode>('search');
  const [createButtonKey, setCreateButtonKey] = useState(0);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [tagAction, setTagAction] = useState<'add' | 'remove' | null>(null);
  const [tagSaving, setTagSaving] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);
  const [tagsError, setTagsError] = useState<string | null>(null);
  const [decksError, setDecksError] = useState<string | null>(null);
  const searching = normalizeSearchText(query).length > 0;
  const filtering =
    searching || selectedTags.length > 0 || selectedDecks.length > 0 || untaggedOnly || unlinkedOnly;
  const matchingTags = useMemo(() => filterTagNames(tags ?? [], sourceQuery), [tags, sourceQuery]);
  const selectedTagKeys = useMemo(() => new Set(selectedTags.map(tagKey)), [selectedTags]);
  const matchingDecks = useMemo(() => filterDecksByName(decks ?? [], sourceQuery), [decks, sourceQuery]);
  const selectedDeckIds = useMemo(() => new Set(selectedDecks.map((deck) => deck.id)), [selectedDecks]);
  const visibleCards = useMemo(() => {
    if (cards === null) {
      return [];
    }
    const byText = searchFlashcards(cards, query);
    const searched = mode === 'list' ? [...includeSelected(cards, byText, selectedIds)] : byText;
    const byTags = untaggedOnly ? filterFlashcardsWithoutTags(searched) : filterFlashcardsByTags(searched, selectedTags);
    return unlinkedOnly
      ? filterFlashcardsWithoutDecks(byTags)
      : filterFlashcardsByDecks(
          byTags,
          selectedDecks.map((deck) => deck.id),
        );
  }, [cards, mode, query, selectedDecks, selectedIds, selectedTags, unlinkedOnly, untaggedOnly]);
  const catalogsEmpty = tags !== null && decks !== null && tags.length === 0 && decks.length === 0;
  const sourceEmptyLabel =
    tags === null || decks === null
      ? 'Cargando…'
      : catalogsEmpty
        ? 'No hay etiquetas ni mazos'
        : 'Nada coincide con la búsqueda';
  const sourceError = tags === null ? tagsError : decks === null ? decksError : null;
  const selectedCards = useMemo(
    () => (cards === null ? [] : cards.filter((card) => selectedIds.has(card.id))),
    [cards, selectedIds],
  );
  const hasSelection = selectedCards.length > 0;
  const deleteCopy = deleteCardCopy(selectedCards.map((card) => card.front));
  const selectedCardTags = useMemo(
    () => selectedCards.flatMap((card) => card.tags ?? []),
    [selectedCards],
  );

  const changeMode = useCallback((next: CardMode) => {
    if (mode === 'list' && next !== 'list') {
      setSelectedIds(EMPTY_SELECTION);
      setDeleteOpen(false);
      setDeleteError(null);
      if (!tagSaving) {
        setTagAction(null);
        setTagError(null);
      }
    }
    setMode(next);
  }, [mode, tagSaving]);
  const untaggedChip = useMemo<FilterChip>(
    () => ({
      key: UNTAGGED_CHIP_KEY,
      label: 'Sin etiqueta asignada',
      selected: untaggedOnly,
      accessibilityLabel: 'Sin etiqueta asignada',
      Icon: TagIcon,
    }),
    [untaggedOnly],
  );
  const unlinkedChip = useMemo<FilterChip>(
    () => ({
      key: UNLINKED_CHIP_KEY,
      label: 'Sin mazos vinculados',
      selected: unlinkedOnly,
      accessibilityLabel: 'Sin mazos vinculados',
      Icon: DeckIcon,
    }),
    [unlinkedOnly],
  );
  const selectedChips = useMemo<FilterChip[]>(
    () => [
      ...(untaggedOnly ? [untaggedChip] : []),
      ...selectedTags.map((tag) => ({
        key: `tag:${tagKey(tag)}`,
        label: tag,
        selected: true,
        accessibilityLabel: `Etiqueta ${tag}`,
        Icon: TagIcon,
      })),
      ...(unlinkedOnly ? [unlinkedChip] : []),
      ...selectedDecks.map((deck) => ({
        key: `deck:${deck.id}`,
        label: deck.name,
        selected: true,
        accessibilityLabel: `Mazo ${deck.name}`,
        Icon: DeckIcon,
      })),
    ],
    [selectedDecks, selectedTags, unlinkedChip, unlinkedOnly, untaggedChip, untaggedOnly],
  );
  const absenceChips = useMemo<FilterChip[]>(() => [untaggedChip, unlinkedChip], [unlinkedChip, untaggedChip]);
  const sourceChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [
      ...selectedTags.map((tag) => ({
        key: `tag:${tagKey(tag)}`,
        label: tag,
        selected: true,
        accessibilityLabel: `Etiqueta ${tag}`,
        Icon: TagIcon,
      })),
      ...matchingTags
        .filter((tag) => !selectedTagKeys.has(tagKey(tag)))
        .map((tag) => ({
          key: `tag:${tagKey(tag)}`,
          label: tag,
          selected: false,
          accessibilityLabel: `Etiqueta ${tag}`,
          Icon: TagIcon,
        })),
      ...selectedDecks.map((deck) => ({
        key: `deck:${deck.id}`,
        label: deck.name,
        selected: true,
        accessibilityLabel: `Mazo ${deck.name}`,
        Icon: DeckIcon,
      })),
      ...matchingDecks
        .filter((deck) => !selectedDeckIds.has(deck.id))
        .map((deck) => ({
          key: `deck:${deck.id}`,
          label: deck.name,
          selected: false,
          accessibilityLabel: `Mazo ${deck.name}`,
          Icon: DeckIcon,
        })),
    ];
    return chips.sort((left, right) => compareSourceChips(left, right, sourceQuery));
  }, [matchingDecks, matchingTags, selectedDeckIds, selectedDecks, selectedTagKeys, selectedTags, sourceQuery]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerActions}>
          <IconButton
            key={createButtonKey}
            icon={PlusIcon}
            accessibilityLabel="Crear tarjeta"
            onPress={() => router.push('/cards/new')}
          />
          <CardModeSwitch value={mode} onChange={changeMode} />
        </View>
      ),
    });
  }, [changeMode, createButtonKey, navigation, mode]);

  const loadCards = useCallback(async (loadMode: 'initial' | 'refresh') => {
    if (loadMode === 'initial') {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const [cardsResult, tagsResult, decksResult] = await Promise.allSettled([
        listFlashcards(),
        listTags(),
        listDecks(),
      ]);
      if (cardsResult.status === 'fulfilled') {
        cardsRef.current = cardsResult.value;
        setCards(cardsResult.value);
        setError(null);
      } else {
        setError(requestErrorMessage(cardsResult.reason));
      }
      if (tagsResult.status === 'fulfilled') {
        const nextTags = tagsResult.value;
        const available = new Set(nextTags.map(tagKey));
        setTags(nextTags);
        setTagsError(null);
        setSelectedTags((current) => current.filter((tag) => available.has(tagKey(tag))));
      } else {
        setTagsError(requestErrorMessage(tagsResult.reason));
      }
      if (decksResult.status === 'fulfilled') {
        const nextDecks = decksResult.value;
        setDecks(nextDecks);
        setDecksError(null);
        setSelectedDecks((current) =>
          current.flatMap((deck) => {
            const fresh = nextDecks.find((item) => item.id === deck.id);
            return fresh ? [fresh] : [];
          }),
        );
      } else {
        setDecksError(requestErrorMessage(decksResult.reason));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Al volver, el botón se monta de nuevo para no quedarse con el aspecto de pulsado.
      setCreateButtonKey((current) => current + 1);
      void loadCards(cardsRef.current === null ? 'initial' : 'refresh');
    }, [loadCards]),
  );

  const pinnedIds = mode === 'list' ? selectedIds : EMPTY_SELECTION;
  const {
    listRef,
    ordered: listedCards,
    onScroll: trackListScroll,
    onScrollBeginDrag: releaseCameraLock,
    onContentSizeChange: holdCamera,
    onItemLayout,
    wrapHeader,
    releaseCameraLock: unlockCamera,
  } = usePinnedSelectionList(visibleCards, pinnedIds);

  const onListScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      trackListScroll(event);
      const visible = event.nativeEvent.contentOffset.y > SCROLL_TOP_OFFSET;
      setShowScrollTop((current) => (current === visible ? current : visible));
    },
    [trackListScroll],
  );

  const scrollToTop = useCallback(() => {
    unlockCamera();
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [listRef, unlockCamera]);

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

  const toggleSelectedCard = useCallback((id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const openDelete = useCallback(() => {
    if (!hasSelection || deleting) {
      return;
    }
    setDeleteError(null);
    setDeleteOpen(true);
  }, [deleting, hasSelection]);

  const closeDelete = useCallback(() => {
    if (deleting) {
      return;
    }
    setDeleteOpen(false);
    setDeleteError(null);
  }, [deleting]);

  const openTags = useCallback(
    (action: 'add' | 'remove') => {
      if (!hasSelection || tagSaving) {
        return;
      }
      setTagError(null);
      setTagAction(action);
    },
    [hasSelection, tagSaving],
  );

  const closeTags = useCallback(() => {
    if (tagSaving) {
      return;
    }
    setTagAction(null);
    setTagError(null);
  }, [tagSaving]);

  const applyTags = useCallback(
    async (adding: string[]) => {
      if (selectedCards.length === 0 || tagSaving) {
        return;
      }

      setTagSaving(true);
      setTagError(null);
      try {
        const { updated, overLimit, error: saveError } = await saveTagAdditions(
          selectedCards.map((card) => ({ id: card.id, label: cardQuote(card.front), tags: card.tags })),
          adding,
          (id, nextTags) => patchFlashcard(id, { tags: nextTags }),
        );
        if (updated.length > 0) {
          const byId = new Map(updated.map((card) => [card.id, card]));
          const apply = (list: Flashcard[] | null) =>
            list === null
              ? list
              : list.map((card) => {
                  const next = byId.get(card.id);
                  return next ? { ...card, ...next, position: next.position ?? card.position } : card;
                });
          setCards(apply);
          cardsRef.current = apply(cardsRef.current);
        }
        const message = [saveError, tagLimitMessage('tarjeta', overLimit)].filter(
          (part) => part != null && part.length > 0,
        );
        if (message.length > 0) {
          setTagError(message.join('\n'));
        } else {
          setTagAction(null);
        }
      } finally {
        setTagSaving(false);
      }
    },
    [selectedCards, tagSaving],
  );

  const removeTags = useCallback(
    async (removing: string[]) => {
      if (selectedCards.length === 0 || tagSaving) {
        return;
      }

      setTagSaving(true);
      setTagError(null);
      try {
        const { updated, error: saveError } = await saveTagRemovals(
          selectedCards.map((card) => ({ id: card.id, label: cardQuote(card.front), tags: card.tags })),
          removing,
          (id, nextTags) => patchFlashcard(id, { tags: nextTags }),
        );
        if (updated.length > 0) {
          const byId = new Map(updated.map((card) => [card.id, card]));
          const apply = (list: Flashcard[] | null) =>
            list === null
              ? list
              : list.map((card) => {
                  const next = byId.get(card.id);
                  return next ? { ...card, ...next, position: next.position ?? card.position } : card;
                });
          setCards(apply);
          cardsRef.current = apply(cardsRef.current);
        }
        if (saveError) {
          setTagError(saveError);
        } else {
          setTagAction(null);
        }
      } finally {
        setTagSaving(false);
      }
    },
    [selectedCards, tagSaving],
  );

  const confirmDelete = useCallback(async () => {
    if (selectedCards.length === 0 || deleting) {
      return;
    }

    const targets = selectedCards;
    setDeleting(true);
    setDeleteError(null);
    try {
      const results = await Promise.allSettled(targets.map((card) => deleteFlashcard(card.id)));
      const deletedIds = new Set(
        targets.filter((_, index) => results[index]?.status === 'fulfilled').map((card) => card.id),
      );
      if (deletedIds.size > 0) {
        setCards((current) => (current === null ? current : current.filter((card) => !deletedIds.has(card.id))));
        cardsRef.current = cardsRef.current?.filter((card) => !deletedIds.has(card.id)) ?? null;
        setSelectedIds((current) => {
          const next = new Set(current);
          for (const id of deletedIds) {
            next.delete(id);
          }
          return next;
        });
      }

      const failure = results.find((result): result is PromiseRejectedResult => result.status === 'rejected');
      if (failure) {
        setDeleteError(requestErrorMessage(failure.reason));
      } else {
        setDeleteOpen(false);
      }
    } finally {
      setDeleting(false);
    }
  }, [deleting, selectedCards]);

  const retry = useCallback(() => {
    void loadCards(cardsRef.current === null ? 'initial' : 'refresh');
  }, [loadCards]);

  const openFilters = useCallback(() => {
    setSourceQuery('');
    setFiltersOpen(true);
  }, []);

  const listHeader =
    filtering || error ? (
      <ThemedView style={styles.header}>
        {filtering ? (
          <ThemedText type="small" themeColor="textSecondary">
            {resultLabel(visibleCards.length)}
          </ThemedText>
        ) : null}
        {error ? (
          <ThemedView type="backgroundElement" style={styles.banner}>
            <ThemedText>{error}</ThemedText>
            <Pressable accessibilityRole="button" onPress={retry}>
              <ThemedText type="linkPrimary">Reintentar</ThemedText>
            </Pressable>
          </ThemedView>
        ) : null}
      </ThemedView>
    ) : null;

  return (
    <ThemedView style={styles.screen}>
      {loading && cards === null ? (
        <LoadingView />
      ) : error && cards === null ? (
        <ErrorView message={error} onRetry={retry} />
      ) : (
        <>
          <ThemedView style={styles.pinned}>
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Buscar tarjetas"
              accessibilityLabel="Buscar tarjetas"
              clearLabel="Borrar búsqueda de tarjetas"
            />
            <View style={styles.filterRow}>
              {selectedChips.map((chip) => (
                <FilterChipButton key={chip.key} chip={chip} Icon={TagIcon} onPress={toggleSource} />
              ))}
              {selectedChips.length > 0 ? (
                <AddChipButton label="Filtrar por etiquetas o mazos" onPress={openFilters} />
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Filtrar por etiquetas o mazos"
                  onPress={openFilters}
                  style={({ pressed }) => [
                    styles.promptChip,
                    {
                      borderColor: theme.line,
                      backgroundColor: pressed ? theme.backgroundSelected : theme.background,
                    },
                    Platform.OS === 'web' ? styles.webPointer : null,
                  ]}>
                  <PlusIcon color={theme.textSecondary} size={16} />
                  <ThemedText type="small">Filtrar por etiquetas o mazos</ThemedText>
                </Pressable>
              )}
            </View>
            {mode === 'list' ? (
              <ListActionBar
                enabled={hasSelection}
                deleteLabel="Borrar tarjetas"
                onDelete={openDelete}
                onAddTags={() => openTags('add')}
                onRemoveTags={() => openTags('remove')}
              />
            ) : null}
          </ThemedView>
          <FlatList
            ref={listRef}
            style={styles.listFlex}
            data={listedCards}
            extraData={{ mode, selectedIds }}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.list}
            scrollEventThrottle={16}
            onScroll={onListScroll}
            onScrollBeginDrag={releaseCameraLock}
            onContentSizeChange={holdCamera}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadCards('refresh')}
                tintColor={theme.text}
                colors={[theme.text]}
              />
            }
            ListHeaderComponent={wrapHeader(listHeader)}
            ListEmptyComponent={
              <ThemedView style={styles.empty}>
                {filtering ? (
                  <ThemedText>Ninguna tarjeta coincide</ThemedText>
                ) : (
                  <>
                    <ThemedText>No hay tarjetas</ThemedText>
                    <ThemedText themeColor="textSecondary">Cuando haya tarjetas, aparecerán aquí.</ThemedText>
                    <PrimaryButton label="Crear tarjeta" onPress={() => router.push('/cards/new')} />
                  </>
                )}
              </ThemedView>
            }
            renderItem={({ item }) => (
              <View
                collapsable={false}
                onLayout={(event) => onItemLayout(item.id, event.nativeEvent.layout.height)}>
                <FlashcardRow
                  card={item}
                  tapAction={mode === 'list' ? 'select' : 'open'}
                  selected={mode === 'list' && selectedIds.has(item.id)}
                  pressAccessibilityHint={
                    mode === 'list'
                      ? undefined
                      : mode === 'edit'
                        ? 'Abre la edición de la tarjeta'
                        : 'Abre la tarjeta'
                  }
                  onPress={() => {
                    if (mode === 'list') {
                      toggleSelectedCard(item.id);
                      return;
                    }
                    router.push((mode === 'edit' ? `/cards/${item.id}/edit` : `/cards/${item.id}`) as Href);
                  }}
                />
              </View>
            )}
          />
          {showScrollTop ? <ScrollToTopButton onPress={scrollToTop} /> : null}
          <ConfirmDeleteDialog
            visible={deleteOpen && mode === 'list'}
            title={deleteCopy.title}
            message={deleteCopy.message}
            busy={deleting}
            error={deleteError}
            onCancel={closeDelete}
            onConfirm={() => void confirmDelete()}
          />
          <TagAssignScreen
            visible={tagAction != null && mode === 'list'}
            mode={tagAction ?? 'add'}
            hint={
              tagAction === 'remove'
                ? 'Se quitarán de las tarjetas seleccionadas.'
                : 'Se añadirán a las tarjetas seleccionadas.'
            }
            extraTags={selectedCardTags}
            busy={tagSaving}
            error={tagError}
            onClose={closeTags}
            onApply={(nextTags) => void (tagAction === 'remove' ? removeTags(nextTags) : applyTags(nextTags))}
          />
          <ChipPicker
            visible={filtersOpen}
            closeLabel="Cerrar filtros"
            onClose={() => setFiltersOpen(false)}
            query={sourceQuery}
            onQueryChange={setSourceQuery}
            placeholder="Buscar etiquetas y mazos"
            searchLabel="Buscar etiquetas y mazos"
            clearLabel="Borrar búsqueda de etiquetas y mazos"
            chips={sourceChips}
            leadingChips={absenceChips}
            Icon={TagIcon}
            emptyLabel={sourceEmptyLabel}
            error={sourceChips.length === 0 ? sourceError : null}
            onPress={toggleSource}
            onRetry={retry}
          />
        </>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  pinned: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
  },
  promptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: Spacing.one,
    paddingLeft: Spacing.two,
    paddingRight: Spacing.three,
  },
  webPointer: {
    cursor: 'pointer',
  },
  listFlex: {
    flex: 1,
  },
  list: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
    gap: Spacing.three,
    flexGrow: 1,
  },
  header: {
    gap: Spacing.three,
    marginBottom: Spacing.two,
  },
  empty: {
    gap: Spacing.two,
    paddingVertical: Spacing.five,
  },
  banner: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
});
