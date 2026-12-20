import { router, useFocusEffect, useNavigation, type Href } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { BackLink } from '@/components/back-link';
import { AddChipButton } from '@/components/chip-picker';
import { DeckCoverEditor, type DeckCoverEditorHandle } from '@/components/deck-cover-editor';
import { DeckReorderCell, DeckReorderProvider, type ListFrame, type ReorderControls } from '@/components/deck-reorder';
import { ErrorView } from '@/components/error-view';
import { ExistingCardPicker } from '@/components/existing-card-picker';
import { FilterChipButton } from '@/components/filter-chip-box';
import { FlashcardRow } from '@/components/flashcard-row';
import { TagIcon } from '@/components/icons';
import { LoadingView } from '@/components/loading-view';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DEFAULT_DECK_COVER_COLOR, MaxContentWidth, Spacing } from '@/constants/theme';
import { useCatalogPickerResult } from '@/hooks/use-catalog-picker';
import { useTheme } from '@/hooks/use-theme';
import { ApiError } from '@/services/api-client';
import { createDeck, deleteDeck, patchDeck } from '@/services/decks';
import { loadFreeStudyDeck } from '@/services/free-study-cache';
import {
  clearPendingFreeStudyCards,
  loadStagedFreeStudySave,
  takePendingFreeStudyCards,
} from '@/services/free-study-save';
import { getFlashcard, linkFlashcard, listFlashcardsByDeck, reorderFlashcards, unlinkFlashcard } from '@/services/flashcards';
import type { DeckCover, Flashcard } from '@/types/api';
import { MAX_DECK_TAGS } from '@/utils/assign-tags';
import { tagKey } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

const NAME_MAX_LENGTH = 120;
const DESCRIPTION_MAX_LENGTH = 2000;
const SMALL_SCREEN_HEIGHT = 960;
const DEFAULT_COVER: DeckCover = { type: 'COLOR', value: DEFAULT_DECK_COVER_COLOR };

function scrollTopSetter(node: object): ((this: unknown, value: number) => void) | null {
  let current: object | null = node;
  while (current) {
    const descriptor = Object.getOwnPropertyDescriptor(current, 'scrollTop');
    if (descriptor) {
      return typeof descriptor.set === 'function' ? descriptor.set : null;
    }
    current = Object.getPrototypeOf(current);
  }
  return null;
}

function pinDescriptionToStart(node: ComponentRef<typeof TextInput>) {
  if (Platform.OS === 'web') {
    const element = node as unknown as HTMLTextAreaElement;
    const length = typeof element.value === 'string' ? element.value.length : 0;
    const atEnd =
      typeof element.selectionStart === 'number' &&
      element.selectionStart === length &&
      element.selectionEnd === length;
    if (atEnd && typeof element.setSelectionRange === 'function') {
      element.setSelectionRange(0, 0);
    }
    scrollTopSetter(element)?.call(element, 0);
    return;
  }
  node.setSelection(0, 0);
}

function mergeIncoming(current: Flashcard[], incoming: Flashcard[]): Flashcard[] {
  const known = new Set(current.map((card) => card.id));
  const fresh = incoming.filter((card) => !known.has(card.id));
  return fresh.length === 0 ? current : [...fresh, ...current];
}

async function fetchCards(ids: string[]): Promise<Map<string, Flashcard>> {
  const entries = await Promise.all(
    ids.map(async (id) => {
      try {
        return [id, await getFlashcard(id)] as const;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          return null;
        }
        throw error;
      }
    }),
  );
  return new Map(entries.filter((entry): entry is readonly [string, Flashcard] => entry !== null));
}

function withFreshCards(
  current: Flashcard[],
  incoming: Flashcard[],
  fresh: Map<string, Flashcard>,
  fetched: Set<string>,
): Flashcard[] {
  const known = new Set(current.map((card) => card.id));
  const added = incoming.flatMap((card) => {
    if (known.has(card.id)) {
      return [];
    }
    const next = fresh.get(card.id);
    return next ? [next] : [];
  });
  const kept = current.flatMap((card) => {
    const next = fresh.get(card.id);
    if (next) {
      return [next];
    }
    return fetched.has(card.id) ? [] : [card];
  });
  return added.length === 0 ? kept : [...added, ...kept];
}

function FeedbackBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <ThemedView type="backgroundElement" style={styles.banner}>
      <ThemedText>{message}</ThemedText>
      <Pressable accessibilityRole="button" onPress={onRetry}>
        <ThemedText type="linkPrimary">Reintentar</ThemedText>
      </Pressable>
    </ThemedView>
  );
}

export function SaveFreeStudyScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const { height: windowHeight } = useWindowDimensions();
  const ready = useRef(false);
  const mounted = useRef(true);
  const savingRef = useRef(false);
  const draftDeckId = useRef<string | null>(null);
  const cardsRef = useRef<Flashcard[] | null>(null);
  const refreshGeneration = useRef(0);
  const detachedRef = useRef<Set<string>>(new Set());
  const listRef = useRef<FlatList<Flashcard>>(null);
  const listFrame = useRef<ListFrame>({ top: 0, height: 0 });
  const listNode = useRef<LayoutChangeEvent['target'] | null>(null);
  const reorderControls = useRef<ReorderControls>({
    setOffset: () => undefined,
    scrollTo: () => undefined,
    measure: () => undefined,
  });
  const [cards, setCards] = useState<Flashcard[] | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const coverEditor = useRef<DeckCoverEditorHandle>(null);
  const [cover, setCover] = useState<DeckCover>(DEFAULT_COVER);
  const [coverColumnHeight, setCoverColumnHeight] = useState(0);
  const [titleHeight, setTitleHeight] = useState(0);
  const [descriptionLabelHeight, setDescriptionLabelHeight] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardsError, setCardsError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [detachedIds, setDetachedIds] = useState<Set<string>>(new Set());
  const [pickerOpen, setPickerOpen] = useState(false);
  const { openTags } = useCatalogPickerResult((pending) => {
    if (pending.kind === 'tags') {
      setSelectedTags(pending.tags);
    }
  });

  const pinSaveActions = windowHeight < SMALL_SCREEN_HEIGHT;

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Guardar estudio libre',
      headerBackVisible: false,
      headerLeft: () => <BackLink />,
    });
  }, [navigation]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearPendingFreeStudyCards();
    };
  }, []);

  useEffect(() => {
    const addListener = navigation.addListener as (event: string, callback: () => void) => () => void;
    return addListener('beforeRemove', () => {
      if (savingRef.current) {
        return;
      }
      const id = draftDeckId.current;
      draftDeckId.current = null;
      if (id) {
        void deleteDeck(id);
      }
    });
  }, [navigation]);

  useEffect(() => {
    cardsRef.current = cards;
  }, [cards]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const staged = loadStagedFreeStudySave();
      const stored = staged ?? (await loadFreeStudyDeck());
      if (!stored) {
        setCards(null);
        setMissing(true);
        setError(null);
        return;
      }
      cardsRef.current = stored;
      ready.current = true;
      setCards(stored);
      setMissing(false);
      setError(null);
    } catch (requestError) {
      setError(requestErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const applyCards = useCallback((next: Flashcard[]) => {
    cardsRef.current = next;
    setCards(next);
    setDetachedIds((current) => {
      const present = new Set(next.map((card) => card.id));
      const filtered = new Set([...current].filter((id) => present.has(id)));
      if (filtered.size === current.size && [...filtered].every((id) => current.has(id))) {
        detachedRef.current = filtered;
        return current;
      }
      detachedRef.current = filtered;
      return filtered;
    });
    setCardsError(null);
  }, []);

  const refreshCards = useCallback(
    async (incoming: Flashcard[]) => {
      const generation = refreshGeneration.current + 1;
      refreshGeneration.current = generation;
      const current = cardsRef.current ?? [];
      const ids: string[] = [];
      const seen = new Set<string>();
      for (const card of [...incoming, ...current]) {
        if (seen.has(card.id)) {
          continue;
        }
        seen.add(card.id);
        ids.push(card.id);
      }
      const fresh = await fetchCards(ids);
      if (generation !== refreshGeneration.current) {
        return;
      }
      applyCards(withFreshCards(cardsRef.current ?? [], incoming, fresh, seen));
    },
    [applyCards],
  );

  useFocusEffect(
    useCallback(() => {
      if (!ready.current) {
        return;
      }
      const incoming = takePendingFreeStudyCards();
      if (incoming.length > 0) {
        const merged = mergeIncoming(cardsRef.current ?? [], incoming);
        cardsRef.current = merged;
        setCards(merged);
      }
      let active = true;
      void refreshCards(incoming).catch((requestError: unknown) => {
        if (!active) {
          return;
        }
        setCardsError(requestErrorMessage(requestError));
      });
      return () => {
        active = false;
      };
    }, [refreshCards]),
  );

  const removeTag = useCallback(
    (key: string) => {
      if (saving) {
        return;
      }
      setSelectedTags((current) => current.filter((tag) => tagKey(tag) !== key));
    },
    [saving],
  );

  const descriptionSectionHeight =
    coverColumnHeight > 0 && titleHeight > 0 ? Math.max(0, coverColumnHeight - titleHeight - Spacing.three) : 0;
  const descriptionInputHeight =
    descriptionSectionHeight > 0 && descriptionLabelHeight > 0
      ? Math.max(0, descriptionSectionHeight - descriptionLabelHeight - Spacing.two)
      : 0;
  const descriptionInput = useRef<ComponentRef<typeof TextInput>>(null);
  const descriptionFocused = useRef(false);

  useEffect(() => {
    if (descriptionInputHeight <= 0) {
      return;
    }
    let frames = 0;
    let frame = 0;
    const pinTop = () => {
      if (descriptionFocused.current) {
        return;
      }
      const node = descriptionInput.current;
      if (!node) {
        return;
      }
      pinDescriptionToStart(node);
      frames += 1;
      if (frames < 8) {
        frame = requestAnimationFrame(pinTop);
      }
    };
    pinTop();
    return () => cancelAnimationFrame(frame);
  }, [descriptionInputHeight]);

  const onCoverColumnLayout = useCallback((height: number) => {
    setCoverColumnHeight((current) => (current === height ? current : height));
  }, []);
  const rememberHeight = useCallback(
    (apply: (height: number) => void) => (event: LayoutChangeEvent) => {
      const next = Math.round(event.nativeEvent.layout.height);
      apply(next);
    },
    [],
  );

  const toggleLink = useCallback(
    (id: string) => {
      if (saving) {
        return;
      }
      setDetachedIds((current) => {
        const next = new Set(current);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        detachedRef.current = next;
        return next;
      });
    },
    [saving],
  );

  const addExistingCards = useCallback((picked: Flashcard[]) => {
    setCards((current) => {
      const incoming = picked.filter((card) => !current?.some((item) => item.id === card.id));
      if (incoming.length === 0) {
        return current;
      }
      const next = current ? [...incoming, ...current] : incoming;
      cardsRef.current = next;
      return next;
    });
    setPickerOpen(false);
  }, []);

  const moveCard = useCallback(
    (from: number, to: number) => {
      if (saving || from === to) {
        return;
      }
      setCards((current) => {
        if (!current || from < 0 || to < 0 || from >= current.length || to >= current.length) {
          return current;
        }
        const next = current.slice();
        const [moved] = next.splice(from, 1);
        if (!moved) {
          return current;
        }
      next.splice(to, 0, moved);
      cardsRef.current = next;
      return next;
      });
    },
    [saving],
  );

  const save = useCallback(async () => {
    const nextName = name.trim();
    const nextDescription = description.trim();
    if (nextName.length === 0) {
      setNotice('El título no puede estar vacío.');
      return;
    }

    setSaving(true);
    savingRef.current = true;
    setNotice(null);
    try {
      const nextCover = (await coverEditor.current?.resolveCover()) ?? null;
      if (!nextCover) {
        return;
      }
      const body = {
        name: nextName,
        description: nextDescription,
        tags: selectedTags,
        cover: nextCover,
      };
      let deckId = draftDeckId.current;
      if (deckId == null) {
        const created = await createDeck(body);
        deckId = created.id;
        draftDeckId.current = deckId;
      } else {
        await patchDeck(deckId, body);
      }

      const detached = detachedRef.current;
      const kept = (cardsRef.current ?? []).filter((card) => !detached.has(card.id));
      const members = await listFlashcardsByDeck(deckId);
      const memberIds = new Set(members.map((card) => card.id));
      const keptIds = new Set(kept.map((card) => card.id));
      for (const card of members) {
        if (!keptIds.has(card.id)) {
          await unlinkFlashcard(deckId, card.id);
        }
      }
      for (const card of kept) {
        if (!memberIds.has(card.id)) {
          await linkFlashcard(deckId, card.id);
        }
      }
      if (kept.length > 0) {
        await reorderFlashcards(
          deckId,
          kept.map((card) => card.id),
        );
      }
      draftDeckId.current = null;
      if (mounted.current) {
        router.dismissTo('/');
      }
    } catch (requestError) {
      if (!mounted.current && draftDeckId.current) {
        const id = draftDeckId.current;
        draftDeckId.current = null;
        void deleteDeck(id);
      } else if (mounted.current) {
        setNotice(requestErrorMessage(requestError));
      }
    } finally {
      savingRef.current = false;
      if (mounted.current) {
        setSaving(false);
      }
    }
  }, [description, name, selectedTags]);

  const saveActions = (
    <View style={styles.section}>
      {notice ? (
        <ThemedText themeColor="danger" style={styles.notice}>
          {notice}
        </ThemedText>
      ) : null}
      <PrimaryButton label="Guardar" loading={saving} onPress={() => void save()} />
      <PrimaryButton label="Volver sin guardar" variant="secondary" disabled={saving} onPress={() => router.back()} />
    </View>
  );

  const listHeader = (
    <View style={styles.header}>
      {error ? <FeedbackBanner message={error} onRetry={() => void load()} /> : null}
      <View style={styles.identity}>
        <DeckCoverEditor
          ref={coverEditor}
          cover={cover}
          disabled={saving}
          onChange={setCover}
          onColumnLayout={onCoverColumnLayout}
        />
        <View
          style={[
            styles.identityFields,
            coverColumnHeight > 0 ? { height: coverColumnHeight, overflow: 'hidden' } : null,
          ]}>
          <View
            style={styles.section}
            onLayout={rememberHeight((height) => setTitleHeight((current) => (current === height ? current : height)))}>
            <ThemedText type="heading">Título</ThemedText>
            <TextInput
              value={name}
              onChangeText={setName}
              editable={!saving}
              maxLength={NAME_MAX_LENGTH}
              accessibilityLabel="Título"
              style={[
                styles.field,
                styles.nameField,
                { color: theme.text, borderColor: theme.line, backgroundColor: theme.backgroundElement },
              ]}
            />
          </View>
          <View
            style={[
              styles.section,
              styles.descriptionSection,
              descriptionSectionHeight > 0
                ? { height: descriptionSectionHeight, maxHeight: descriptionSectionHeight }
                : null,
            ]}>
            <ThemedText
              type="heading"
              onLayout={rememberHeight((height) =>
                setDescriptionLabelHeight((current) => (current === height ? current : height)),
              )}>
              Descripción
            </ThemedText>
            <TextInput
              ref={descriptionInput}
              value={description}
              onChangeText={setDescription}
              onFocus={() => {
                descriptionFocused.current = true;
              }}
              editable={!saving}
              multiline
              scrollEnabled
              maxLength={DESCRIPTION_MAX_LENGTH}
              placeholder="Sin descripción"
              placeholderTextColor={theme.textSecondary}
              textAlignVertical="top"
              accessibilityLabel="Descripción"
              style={[
                styles.field,
                descriptionInputHeight > 0
                  ? { height: descriptionInputHeight, maxHeight: descriptionInputHeight }
                  : styles.descriptionFill,
                { color: theme.text, borderColor: theme.line, backgroundColor: theme.backgroundElement },
              ]}
            />
          </View>
        </View>
      </View>
      <View style={styles.section}>
        <ThemedText type="heading">Etiquetas</ThemedText>
        <View style={styles.tags}>
          {selectedTags.map((tag) => (
            <FilterChipButton
              key={tagKey(tag)}
              chip={{
                key: tagKey(tag),
                label: tag,
                selected: true,
                accessibilityLabel: `Etiqueta ${tag}`,
              }}
              Icon={TagIcon}
              onPress={removeTag}
            />
          ))}
          <AddChipButton
            label="Añadir etiquetas"
            disabled={saving}
            onPress={() => openTags(selectedTags, MAX_DECK_TAGS)}
          />
        </View>
      </View>
      <View style={styles.section}>
        <ThemedText type="heading">Tarjetas</ThemedText>
        <PrimaryButton
          label="Nueva tarjeta"
          variant="secondary"
          disabled={saving}
          onPress={() =>
            router.push({
              pathname: '/cards/new',
              params: { freeStudySave: '1', deckName: name.trim() || 'Estudio libre' },
            } as Href)
          }
        />
        <PrimaryButton
          label="Añadir tarjeta existente"
          variant="secondary"
          disabled={saving}
          onPress={() => setPickerOpen(true)}
        />
        {cardsError ? <FeedbackBanner message={cardsError} onRetry={() => void refreshCards([])} /> : null}
      </View>
    </View>
  );

  const readListFrame = (target: LayoutChangeEvent['target'] | null, fallback?: { y: number; height: number }) => {
    const node = target as {
      measureInWindow?: (callback: (x: number, y: number, width: number, height: number) => void) => void;
      getBoundingClientRect?: () => { top: number; height: number };
    } | null;
    if (node && typeof node.measureInWindow === 'function') {
      node.measureInWindow((_x, y, _width, height) => {
        listFrame.current = { top: y, height };
      });
      return;
    }
    const rect = node?.getBoundingClientRect?.();
    if (rect) {
      listFrame.current = { top: rect.top, height: rect.height };
      return;
    }
    if (fallback) {
      listFrame.current = { top: fallback.y, height: fallback.height };
    }
  };
  reorderControls.current.scrollTo = (offset) => {
    listRef.current?.scrollToOffset({ offset: Math.max(0, offset), animated: false });
  };
  reorderControls.current.measure = () => {
    readListFrame(listNode.current);
  };

  const list = (
    <View
      style={styles.listFlex}
      onLayout={(event) => {
        listNode.current = event.target;
        readListFrame(event.target, event.nativeEvent.layout);
      }}>
      <FlatList
        ref={listRef}
        style={styles.listFlex}
        data={cards ?? []}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        scrollEventThrottle={16}
        onScroll={(event) => reorderControls.current.setOffset(event.nativeEvent.contentOffset.y)}
        CellRendererComponent={DeckReorderCell}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void refreshCards([])
                .catch((requestError: unknown) => setCardsError(requestErrorMessage(requestError)))
                .finally(() => setRefreshing(false));
            }}
            tintColor={theme.text}
            colors={[theme.text]}
          />
        }
        ListHeaderComponent={listHeader}
        ListFooterComponent={pinSaveActions ? undefined : saveActions}
        ListEmptyComponent={
          cardsError || cards === null ? undefined : (
            <ThemedView style={styles.empty}>
              <ThemedText>Este estudio no tiene tarjetas</ThemedText>
            </ThemedView>
          )
        }
        renderItem={({ item, index }) => (
          <FlashcardRow
            card={item}
            index={index}
            onInspect={() => router.push(`/cards/${item.id}` as Href)}
            onEdit={() => router.push(`/cards/${item.id}/edit` as Href)}
            linked={!detachedIds.has(item.id)}
            onToggleLink={() => toggleLink(item.id)}
          />
        )}
      />
    </View>
  );

  if (loading && cards === null) {
    return (
      <ThemedView style={styles.screen}>
        <LoadingView />
      </ThemedView>
    );
  }

  if ((error || missing) && cards === null) {
    return (
      <ThemedView style={styles.screen}>
        <ErrorView message={error ?? 'No hay un estudio libre para guardar.'} onRetry={() => void load()} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <DeckReorderProvider
        enabled={!saving}
        count={cards?.length ?? 0}
        onCommit={moveCard}
        controls={reorderControls}
        listFrame={listFrame}>
        {list}
      </DeckReorderProvider>
      {pinSaveActions ? (
        <View style={[styles.saveBar, { borderTopColor: theme.line }]}>{saveActions}</View>
      ) : null}
      <ExistingCardPicker
        visible={pickerOpen}
        excludedIds={(cards ?? []).map((card) => card.id)}
        onClose={() => setPickerOpen(false)}
        onAdd={addExistingCards}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  listFlex: {
    flex: 1,
  },
  list: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    gap: Spacing.three,
    flexGrow: 1,
  },
  header: {
    gap: Spacing.three,
    marginBottom: Spacing.two,
  },
  section: {
    gap: Spacing.two,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  identityFields: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.three,
  },
  descriptionSection: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  field: {
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    lineHeight: 24,
  },
  nameField: {
    minHeight: 48,
  },
  descriptionFill: {
    flex: 1,
    minHeight: 0,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
  },
  banner: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  notice: {
    textAlign: 'center',
  },
  saveBar: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    borderTopWidth: 1,
  },
  empty: {
    gap: Spacing.two,
    paddingVertical: Spacing.five,
  },
});
