import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { DeckCard } from '@/components/deck-card';
import { DeckModeSwitch, type DeckMode } from '@/components/deck-mode-switch';
import { ErrorView } from '@/components/error-view';
import { IconButton } from '@/components/icon-button';
import { PlusIcon } from '@/components/icons';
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
import { deleteDeck, listDecks, patchDeck } from '@/services/decks';
import type { Deck } from '@/types/api';
import { MAX_DECK_TAGS, saveTagAdditions, saveTagRemovals, tagLimitMessage } from '@/utils/assign-tags';
import { editDeckHref, normalizeSearchText, searchDeckHref, searchDecks, studyDeckHref } from '@/utils/decks';
import { EMPTY_SELECTION, includeSelected } from '@/utils/pinned-selection';
import { requestErrorMessage } from '@/utils/request-feedback';

function resultLabel(count: number): string {
  return count === 1 ? '1 mazo' : `${count} mazos`;
}

function deleteDeckCopy(names: readonly string[]): { title: string; message: string } {
  if (names.length === 1) {
    return {
      title: 'Borrar mazo',
      message: `¿Seguro que quieres borrar «${names[0]}»? Se borra el mazo y las tarjetas se conservan.`,
    };
  }
  return {
    title: 'Borrar mazos',
    message: `¿Seguro que quieres borrar ${names.length} mazos? Se borran los mazos y las tarjetas se conservan.`,
  };
}

export default function DecksScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const decksRef = useRef<Deck[] | null>(null);
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<DeckMode>('study');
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
  const visibleDecks = useMemo(() => {
    if (decks === null) {
      return [];
    }
    const matched = searchDecks(decks, query);
    return mode === 'list' ? includeSelected(decks, matched, selectedIds) : matched;
  }, [decks, mode, query, selectedIds]);
  const selectedDecks = useMemo(
    () => (decks === null ? [] : decks.filter((deck) => selectedIds.has(deck.id))),
    [decks, selectedIds],
  );
  const hasSelection = selectedDecks.length > 0;
  const deleteCopy = deleteDeckCopy(selectedDecks.map((deck) => deck.name));
  const selectedDeckTags = useMemo(
    () => selectedDecks.flatMap((deck) => deck.tags ?? []),
    [selectedDecks],
  );

  const changeMode = useCallback((next: DeckMode) => {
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

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerActions}>
          <IconButton
            key={createButtonKey}
            icon={PlusIcon}
            accessibilityLabel="Crear mazo"
            onPress={() => router.push('/decks/new')}
          />
          <DeckModeSwitch value={mode} onChange={changeMode} />
        </View>
      ),
    });
  }, [changeMode, createButtonKey, navigation, mode]);

  const loadDecks = useCallback(async (loadMode: 'initial' | 'refresh') => {
    if (loadMode === 'initial') {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const data = await listDecks();
      decksRef.current = data;
      setDecks(data);
      setError(null);
    } catch (requestError) {
      setError(requestErrorMessage(requestError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Al volver, el botón se monta de nuevo para no quedarse con el aspecto de pulsado.
      setCreateButtonKey((current) => current + 1);
      void loadDecks(decksRef.current === null ? 'initial' : 'refresh');
    }, [loadDecks]),
  );

  const pinnedIds = mode === 'list' ? selectedIds : EMPTY_SELECTION;
  const {
    listRef,
    ordered: listedDecks,
    onScroll: trackListScroll,
    onScrollBeginDrag: releaseCameraLock,
    onContentSizeChange: holdCamera,
    onItemLayout,
    wrapHeader,
    releaseCameraLock: unlockCamera,
  } = usePinnedSelectionList(visibleDecks, pinnedIds);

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

  const toggleSelectedDeck = useCallback((id: string) => {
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
      if (selectedDecks.length === 0 || tagSaving) {
        return;
      }

      setTagSaving(true);
      setTagError(null);
      try {
        const { updated, overLimit, error: saveError } = await saveTagAdditions(
          selectedDecks.map((deck) => ({ id: deck.id, label: deck.name, tags: deck.tags })),
          adding,
          (id, tags) => patchDeck(id, { tags }),
          MAX_DECK_TAGS,
        );
        if (updated.length > 0) {
          const byId = new Map(updated.map((deck) => [deck.id, deck]));
          const apply = (list: Deck[] | null) =>
            list === null ? list : list.map((deck) => byId.get(deck.id) ?? deck);
          setDecks(apply);
          decksRef.current = apply(decksRef.current);
        }
        const message = [saveError, tagLimitMessage('mazo', overLimit)].filter((part) => part != null && part.length > 0);
        if (message.length > 0) {
          setTagError(message.join('\n'));
        } else {
          setTagAction(null);
        }
      } finally {
        setTagSaving(false);
      }
    },
    [selectedDecks, tagSaving],
  );

  const removeTags = useCallback(
    async (removing: string[]) => {
      if (selectedDecks.length === 0 || tagSaving) {
        return;
      }

      setTagSaving(true);
      setTagError(null);
      try {
        const { updated, error: saveError } = await saveTagRemovals(
          selectedDecks.map((deck) => ({ id: deck.id, label: deck.name, tags: deck.tags })),
          removing,
          (id, tags) => patchDeck(id, { tags }),
        );
        if (updated.length > 0) {
          const byId = new Map(updated.map((deck) => [deck.id, deck]));
          const apply = (list: Deck[] | null) =>
            list === null ? list : list.map((deck) => byId.get(deck.id) ?? deck);
          setDecks(apply);
          decksRef.current = apply(decksRef.current);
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
    [selectedDecks, tagSaving],
  );

  const confirmDelete = useCallback(async () => {
    if (selectedDecks.length === 0 || deleting) {
      return;
    }

    const targets = selectedDecks;
    setDeleting(true);
    setDeleteError(null);
    try {
      const results = await Promise.allSettled(targets.map((deck) => deleteDeck(deck.id)));
      const deletedIds = new Set(
        targets.filter((_, index) => results[index]?.status === 'fulfilled').map((deck) => deck.id),
      );
      if (deletedIds.size > 0) {
        setDecks((current) => (current === null ? current : current.filter((deck) => !deletedIds.has(deck.id))));
        decksRef.current = decksRef.current?.filter((deck) => !deletedIds.has(deck.id)) ?? null;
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
  }, [deleting, selectedDecks]);

  const listHeader =
    searching || error ? (
      <ThemedView style={styles.header}>
        {searching ? (
          <ThemedText type="small" themeColor="textSecondary">
            {resultLabel(visibleDecks.length)}
          </ThemedText>
        ) : null}
        {error ? (
          <ThemedView type="backgroundElement" style={styles.banner}>
            <ThemedText>{error}</ThemedText>
            <Pressable accessibilityRole="button" onPress={() => void loadDecks('refresh')}>
              <ThemedText type="linkPrimary">Reintentar</ThemedText>
            </Pressable>
          </ThemedView>
        ) : null}
      </ThemedView>
    ) : null;

  return (
    <ThemedView style={styles.screen}>
      {loading && decks === null ? (
        <LoadingView />
      ) : error && decks === null ? (
        <ErrorView message={error} onRetry={() => void loadDecks('initial')} />
      ) : (
        <>
          <ThemedView style={styles.pinned}>
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Buscar mazos"
              accessibilityLabel="Buscar mazos"
              clearLabel="Borrar búsqueda"
            />
          </ThemedView>
          <FlatList
            ref={listRef}
            style={styles.listFlex}
            data={listedDecks}
            extraData={{ mode, selectedIds }}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            directionalLockEnabled
            removeClippedSubviews={false}
            contentContainerStyle={[styles.list, mode === 'list' ? styles.listWithActions : null]}
            scrollEventThrottle={16}
            onScroll={onListScroll}
            onScrollBeginDrag={releaseCameraLock}
            onContentSizeChange={holdCamera}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadDecks('refresh')}
                tintColor={theme.text}
                colors={[theme.text]}
              />
            }
            ListHeaderComponent={wrapHeader(listHeader)}
            ListEmptyComponent={
              <ThemedView style={[styles.empty, searching ? null : styles.emptyIdle]}>
                {searching ? (
                  <ThemedText>Ningún mazo coincide con la búsqueda</ThemedText>
                ) : (
                  <>
                    <ThemedText themeColor="textSecondary">No hay mazos creados</ThemedText>
                    <PrimaryButton label="Crear mazo" onPress={() => router.push('/decks/new')} />
                  </>
                )}
              </ThemedView>
            }
            renderItem={({ item }) => (
              <View
                collapsable={false}
                onLayout={(event) => onItemLayout(item.id, event.nativeEvent.layout.height)}>
                <DeckCard
                  deck={item}
                  selected={mode === 'list' && selectedIds.has(item.id)}
                  href={
                    mode === 'list'
                      ? undefined
                      : mode === 'study'
                        ? studyDeckHref(item)
                        : mode === 'search'
                          ? searchDeckHref(item)
                          : editDeckHref(item)
                  }
                  onPress={mode === 'list' ? () => toggleSelectedDeck(item.id) : undefined}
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
              deleteLabel="Borrar mazos"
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
                ? 'Se quitarán de los mazos seleccionados.'
                : 'Se añadirán a los mazos seleccionados.'
            }
            extraTags={selectedDeckTags}
            maxTags={MAX_DECK_TAGS}
            busy={tagSaving}
            error={tagError}
            onClose={closeTags}
            onApply={(tags) => void (tagAction === 'remove' ? removeTags(tags) : applyTags(tags))}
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
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
    gap: Spacing.two,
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
