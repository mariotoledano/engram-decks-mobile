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
import { AddChipButton } from '@/components/chip-picker';
import { ErrorView } from '@/components/error-view';
import { FilterChipButton, type FilterChip } from '@/components/filter-chip-box';
import { FlashcardRow } from '@/components/flashcard-row';
import { IconButton } from '@/components/icon-button';
import { DeckIcon, PlusIcon, TagIcon } from '@/components/icons';
import { ConfirmDeleteDialog, LIST_ACTION_BAR_INSET, ListActionBar } from '@/components/list-action-bar';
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
import { loadLocalCardCatalog } from '@/services/card-library';
import { getDataMode, type DataMode } from '@/services/data-mode';
import { listDecks } from '@/services/decks';
import { deleteFlashcard, listFlashcards, patchFlashcard } from '@/services/flashcards';
import { libraryGeneration } from '@/services/library-generation';
import type { Deck, Flashcard } from '@/types/api';
import { saveTagAdditions, saveTagRemovals, tagLimitMessage } from '@/utils/assign-tags';
import { normalizeSearchText } from '@/utils/decks';
import {
  compareFlashcardsByRecent,
  filterFlashcardsByDecks,
  filterFlashcardsByTags,
  filterFlashcardsWithoutDecks,
  filterFlashcardsWithoutTags,
  searchFlashcards,
  tagKey,
  tagsFromFlashcards,
} from '@/utils/flashcards';
import { openCardListFilter, readCommittedCardListFilter } from '@/utils/card-list-filter';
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

export default function CardsScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const cardsRef = useRef<Flashcard[] | null>(null);
  const loadedRef = useRef<{ generation: number; mode: DataMode } | null>(null);
  const appliedFilterRevision = useRef(0);
  const requestId = useRef(0);
  const [cards, setCards] = useState<Flashcard[] | null>(null);
  const [tags, setTags] = useState<string[] | null>(null);
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedDecks, setSelectedDecks] = useState<Deck[]>([]);
  const [untaggedOnly, setUntaggedOnly] = useState(false);
  const [unlinkedOnly, setUnlinkedOnly] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [query, setQuery] = useState('');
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
  const searching = normalizeSearchText(query).length > 0;
  const filtering =
    searching || selectedTags.length > 0 || selectedDecks.length > 0 || untaggedOnly || unlinkedOnly;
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
    const request = ++requestId.current;
    const mode = getDataMode();
    if (loadMode === 'initial') {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    const acceptTags = (nextTags: string[]) => {
      const available = new Set(nextTags.map(tagKey));
      setTags(nextTags);
      setSelectedTags((current) => current.filter((tag) => available.has(tagKey(tag))));
    };

    const acceptDecks = (nextDecks: Deck[]) => {
      setDecks(nextDecks);
      setSelectedDecks((current) =>
        current.flatMap((deck) => {
          const fresh = nextDecks.find((item) => item.id === deck.id);
          return fresh ? [fresh] : [];
        }),
      );
    };

    const stillCurrent = () => request === requestId.current && getDataMode() === mode;

    try {
      if (mode === 'local') {
        const catalog = await loadLocalCardCatalog();
        if (!stillCurrent()) {
          return;
        }
        cardsRef.current = catalog.cards;
        setCards(catalog.cards);
        setError(null);
        acceptTags(catalog.tags);
        acceptDecks(catalog.decks);
        loadedRef.current = { generation: catalog.generation, mode: catalog.mode };
        return;
      }

      const generation = libraryGeneration();
      const [cardsResult, decksResult] = await Promise.allSettled([listFlashcards(), listDecks()]);
      if (!stillCurrent()) {
        return;
      }
      if (cardsResult.status === 'fulfilled') {
        const sorted = [...cardsResult.value].sort(compareFlashcardsByRecent);
        cardsRef.current = sorted;
        setCards(sorted);
        setError(null);
        acceptTags(tagsFromFlashcards(sorted));
      } else {
        setError(requestErrorMessage(cardsResult.reason));
      }
      if (decksResult.status === 'fulfilled') {
        acceptDecks(decksResult.value);
      }
      if (cardsResult.status === 'fulfilled' && decksResult.status === 'fulfilled') {
        loadedRef.current = { generation, mode };
      }
    } catch (requestError) {
      if (stillCurrent()) {
        setError(requestErrorMessage(requestError));
      }
    } finally {
      if (request === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Al volver, el botón se monta de nuevo para no quedarse con el aspecto de pulsado.
      setCreateButtonKey((current) => current + 1);
      const pendingFilter = readCommittedCardListFilter();
      if (pendingFilter && pendingFilter.revision !== appliedFilterRevision.current) {
        appliedFilterRevision.current = pendingFilter.revision;
        setSelectedTags(pendingFilter.filter.tags);
        setSelectedDecks(pendingFilter.filter.decks);
        setUntaggedOnly(pendingFilter.filter.untaggedOnly);
        setUnlinkedOnly(pendingFilter.filter.unlinkedOnly);
      }
      const loaded = loadedRef.current;
      if (
        cardsRef.current !== null &&
        loaded != null &&
        loaded.generation === libraryGeneration() &&
        loaded.mode === getDataMode()
      ) {
        return;
      }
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
    openCardListFilter({
      tags: selectedTags,
      decks: selectedDecks,
      untaggedOnly,
      unlinkedOnly,
    });
    router.push('/cards/filters' as Href);
  }, [selectedDecks, selectedTags, unlinkedOnly, untaggedOnly]);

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
          </ThemedView>
          <FlatList
            ref={listRef}
            style={styles.listFlex}
            data={listedCards}
            extraData={{ mode, selectedIds }}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.list, mode === 'list' ? styles.listWithActions : null]}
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
              <ThemedView style={[styles.empty, filtering ? null : styles.emptyIdle]}>
                {filtering ? (
                  <ThemedText>Ninguna tarjeta coincide</ThemedText>
                ) : (
                  <>
                    <ThemedText themeColor="textSecondary">No hay tarjetas creadas</ThemedText>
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
          {showScrollTop ? (
            <ScrollToTopButton
              onPress={scrollToTop}
              bottom={mode === 'list' ? LIST_ACTION_BAR_INSET + Spacing.two : undefined}
            />
          ) : null}
          {mode === 'list' ? (
            <ListActionBar
              enabled={hasSelection}
              deleteLabel="Borrar tarjetas"
              onDelete={openDelete}
              onAddTags={() => openTags('add')}
              onRemoveTags={() => openTags('remove')}
            />
          ) : null}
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
  listWithActions: {
    paddingBottom: Spacing.three + LIST_ACTION_BAR_INSET,
  },
  header: {
    gap: Spacing.three,
    marginBottom: Spacing.two,
  },
  empty: {
    gap: Spacing.two,
  },
  emptyIdle: {
    marginTop: Spacing.four,
  },
  banner: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
});
