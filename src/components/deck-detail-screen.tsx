import { router, useFocusEffect, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { FlatList, Platform, Pressable, RefreshControl, StyleSheet, TextInput, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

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
import { getDeck, patchDeck } from '@/services/decks';
import { linkFlashcard, listFlashcardsByDeck, reorderFlashcards, unlinkFlashcard } from '@/services/flashcards';
import type { Deck, DeckCover, Flashcard } from '@/types/api';
import { MAX_DECK_TAGS } from '@/utils/assign-tags';
import { tagKey } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

const NAME_MAX_LENGTH = 120;
const DESCRIPTION_MAX_LENGTH = 2000;

function routeParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function sameIds(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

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

function mergeDeckCards(current: Flashcard[] | null, loaded: Flashcard[], stagedIds: Set<string>): Flashcard[] {
  if (!current) {
    return loaded;
  }
  const loadedById = new Map(loaded.map((card) => [card.id, card]));
  const kept = current.flatMap((card) => {
    if (stagedIds.has(card.id) && !loadedById.has(card.id)) {
      return [card];
    }
    const fresh = loadedById.get(card.id);
    return fresh ? [fresh] : [];
  });
  const known = new Set(kept.map((card) => card.id));
  const added = loaded.filter((card) => !known.has(card.id));
  return added.length === 0 ? kept : [...added, ...kept];
}

function placeArrivalsFirst(previous: string[] | null, loaded: Flashcard[]): Flashcard[] {
  if (!previous) {
    return loaded;
  }
  const previousIds = new Set(previous);
  const arrived = loaded.filter((card) => !previousIds.has(card.id));
  if (arrived.length === 0) {
    return loaded;
  }
  const byId = new Map(loaded.map((card) => [card.id, card]));
  const rest = previous.flatMap((id) => {
    const card = byId.get(id);
    return card ? [card] : [];
  });
  return [...arrived, ...rest];
}

function orderAfterMembershipEdits(
  saved: string[],
  stagedIds: Set<string>,
  detachedIds: Set<string>,
  linkedIds: string[],
): string[] {
  const base = saved.filter((id) => !detachedIds.has(id) && !stagedIds.has(id));
  return [...base, ...linkedIds];
}

function TagChip({ label }: { label: string }) {
  const theme = useTheme();

  return (
    <View
      accessibilityLabel={`Etiqueta ${label}`}
      style={[styles.chip, { backgroundColor: theme.background, borderColor: theme.line }]}>
      <TagIcon color={theme.textSecondary} size={16} />
      <ThemedText type="small" numberOfLines={1} style={styles.chipLabel}>
        {label}
      </ThemedText>
    </View>
  );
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

interface DeckDetailScreenProps {
  editable?: boolean;
}

const SMALL_SCREEN_HEIGHT = 960;

export function DeckDetailScreen({ editable = false }: DeckDetailScreenProps) {
  const theme = useTheme();
  const navigation = useNavigation();
  const { height: windowHeight } = useWindowDimensions();
  const params = useLocalSearchParams<{ deckId: string }>();
  const deckId = routeParam(params.deckId);
  const formReady = useRef(false);
  const hasLoaded = useRef(false);
  const orderDirty = useRef(false);
  const savedOrder = useRef<string[] | null>(null);
  const stagedIds = useRef<Set<string>>(new Set());
  const detachedRef = useRef<Set<string>>(new Set());
  const listRef = useRef<FlatList<Flashcard>>(null);
  const listFrame = useRef<ListFrame>({ top: 0, height: 0 });
  const listNode = useRef<LayoutChangeEvent['target'] | null>(null);
  const reorderControls = useRef<ReorderControls>({
    setOffset: () => undefined,
    scrollTo: () => undefined,
    measure: () => undefined,
  });
  const [deck, setDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<Flashcard[] | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const coverEditor = useRef<DeckCoverEditorHandle>(null);
  const [cover, setCover] = useState<DeckCover | undefined>(undefined);
  const [coverColumnHeight, setCoverColumnHeight] = useState(0);
  const [titleHeight, setTitleHeight] = useState(0);
  const [descriptionLabelHeight, setDescriptionLabelHeight] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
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
  const shownTags = editable ? selectedTags : (deck?.tags ?? []);

  const pinSaveActions = editable && windowHeight < SMALL_SCREEN_HEIGHT;

  useLayoutEffect(() => {
    navigation.setOptions({
      title: editable ? 'Edición de mazo' : (deck?.name ?? ''),
      headerBackVisible: false,
      headerLeft: () => <BackLink />,
    });
  }, [deck?.name, editable, navigation]);

  const load = useCallback(async (loadMode: 'initial' | 'refresh') => {
    if (loadMode === 'initial') {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const [deckResult, cardsResult] = await Promise.allSettled([getDeck(deckId), listFlashcardsByDeck(deckId)]);
      if (deckResult.status === 'fulfilled') {
        const loaded = deckResult.value;
        setDeck(loaded);
        setError(null);
        if (editable && !formReady.current) {
          setName(loaded.name);
          setDescription(loaded.description ?? '');
          setCover(loaded.cover ?? { type: 'COLOR', value: DEFAULT_DECK_COVER_COLOR });
          setSelectedTags(loaded.tags ?? []);
          formReady.current = true;
        }
      } else {
        setError(requestErrorMessage(deckResult.reason));
      }
      if (cardsResult.status === 'fulfilled') {
        const loadedCards = cardsResult.value;
        const keepLocal = editable && (orderDirty.current || stagedIds.current.size > 0);
        if (keepLocal) {
          setCards((current) => mergeDeckCards(current, loadedCards, stagedIds.current));
        } else {
          setCards(placeArrivalsFirst(savedOrder.current, loadedCards));
          savedOrder.current = loadedCards.map((card) => card.id);
        }
        if (editable) {
          const present = new Set(loadedCards.map((card) => card.id));
          setDetachedIds((current) => {
            const next = new Set([...current].filter((id) => present.has(id) || stagedIds.current.has(id)));
            if (next.size === current.size && [...next].every((id) => current.has(id))) {
              return current;
            }
            detachedRef.current = next;
            return next;
          });
        }
        setCardsError(null);
      } else {
        setCardsError(requestErrorMessage(cardsResult.reason));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [deckId, editable]);

  useFocusEffect(
    useCallback(() => {
      const mode = hasLoaded.current ? 'refresh' : 'initial';
      hasLoaded.current = true;
      void load(mode);
    }, [load]),
  );

  const retry = useCallback(() => {
    void load(deck === null ? 'initial' : 'refresh');
  }, [deck, load]);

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
    editable && coverColumnHeight > 0 && titleHeight > 0 ? Math.max(0, coverColumnHeight - titleHeight - Spacing.three) : 0;
  const descriptionInputHeight =
    descriptionSectionHeight > 0 && descriptionLabelHeight > 0
      ? Math.max(0, descriptionSectionHeight - descriptionLabelHeight - Spacing.two)
      : 0;
  const descriptionInput = useRef<ComponentRef<typeof TextInput>>(null);
  const descriptionFocused = useRef(false);

  useEffect(() => {
    descriptionFocused.current = false;
  }, [deckId]);

  useEffect(() => {
    if (!editable || descriptionInputHeight <= 0) {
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
  }, [deckId, descriptionInputHeight, editable]);

  const onCoverColumnLayout = useCallback((height: number) => {
    setCoverColumnHeight((current) => (current === height ? current : height));
  }, []);
  const rememberHeight = useCallback((apply: (height: number) => void) => (event: LayoutChangeEvent) => {
    const next = Math.round(event.nativeEvent.layout.height);
    apply(next);
  }, []);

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
      for (const card of incoming) {
        stagedIds.current.add(card.id);
      }
      return current ? [...incoming, ...current] : incoming;
    });
    setPickerOpen(false);
  }, []);

  const moveCard = useCallback((from: number, to: number) => {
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
      return next;
    });
    orderDirty.current = true;
  }, [saving]);

  const save = useCallback(async () => {
    const nextName = name.trim();
    const nextDescription = description.trim();
    if (nextName.length === 0) {
      setNotice('El título no puede estar vacío.');
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const nextCover = (await coverEditor.current?.resolveCover()) ?? null;
      if (!nextCover) {
        return;
      }
      await patchDeck(deckId, {
        name: nextName,
        description: nextDescription,
        tags: selectedTags,
        cover: nextCover,
      });
      const detached = detachedRef.current;
      const staged = stagedIds.current;
      const currentCards = cards ?? [];
      const kept = currentCards.filter((card) => !detached.has(card.id));
      const toUnlink = currentCards.filter((card) => detached.has(card.id) && !staged.has(card.id));
      const toLink = kept.filter((card) => staged.has(card.id));
      for (const card of toUnlink) {
        await unlinkFlashcard(deckId, card.id);
      }
      for (const card of toLink) {
        await linkFlashcard(deckId, card.id);
      }
      const ids = kept.map((card) => card.id);
      const serverOrder =
        savedOrder.current === null
          ? null
          : orderAfterMembershipEdits(
              savedOrder.current,
              staged,
              detached,
              toLink.map((card) => card.id),
            );
      if (serverOrder !== null && !sameIds(serverOrder, ids)) {
        await reorderFlashcards(deckId, ids);
      }
      router.back();
    } catch (requestError) {
      setNotice(requestErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }, [cards, deckId, description, name, selectedTags]);

  const saveActions = editable ? (
    <View style={styles.section}>
      {notice ? (
        <ThemedText themeColor="danger" style={styles.notice}>
          {notice}
        </ThemedText>
      ) : null}
      <PrimaryButton label="Guardar" loading={saving} onPress={() => void save()} />
      <PrimaryButton
        label="Volver sin guardar"
        variant="secondary"
        disabled={saving}
        onPress={() => router.back()}
      />
    </View>
  ) : null;

  const listHeader = deck ? (
    <View style={styles.header}>
      {error ? <FeedbackBanner message={error} onRetry={retry} /> : null}
      {editable ? (
        <View style={styles.identity}>
          <DeckCoverEditor
            ref={coverEditor}
            cover={cover ?? deck.cover ?? { type: 'COLOR', value: DEFAULT_DECK_COVER_COLOR }}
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
      ) : (
        <View style={styles.identity}>
          <View style={styles.identityFields}>
            <View style={styles.section}>
              <ThemedText type="heading">Título</ThemedText>
              <TextInput
                value={deck.name}
                editable={false}
                accessibilityLabel="Título"
                style={[
                  styles.field,
                  styles.nameField,
                  { color: theme.text, borderColor: theme.line, backgroundColor: theme.backgroundElement },
                ]}
              />
            </View>
            <View style={styles.section}>
              <ThemedText type="heading">Descripción</ThemedText>
              <TextInput
                value={deck.description ?? ''}
                editable={false}
                multiline
                scrollEnabled={false}
                placeholder="Sin descripción"
                placeholderTextColor={theme.textSecondary}
                textAlignVertical="top"
                accessibilityLabel="Descripción"
                style={[
                  styles.field,
                  styles.descriptionField,
                  { color: theme.text, borderColor: theme.line, backgroundColor: theme.backgroundElement },
                ]}
              />
            </View>
          </View>
        </View>
      )}
      <View style={styles.section}>
        <ThemedText type="heading">Etiquetas</ThemedText>
        {shownTags.length > 0 || editable ? (
          <View style={styles.tags}>
            {shownTags.map((tag) =>
              editable ? (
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
              ) : (
                <TagChip key={tag} label={tag} />
              ),
            )}
            {editable ? (
              <AddChipButton
                label="Añadir etiquetas"
                disabled={saving}
                onPress={() => openTags(selectedTags, MAX_DECK_TAGS)}
              />
            ) : null}
          </View>
        ) : (
          <ThemedText themeColor="textSecondary">Sin etiquetas</ThemedText>
        )}
      </View>
      <View style={styles.section}>
        <ThemedText type="heading">Tarjetas</ThemedText>
        {editable ? (
          <PrimaryButton
            label="Nueva tarjeta"
            variant="secondary"
            disabled={saving}
            onPress={() =>
              router.push({
                pathname: '/cards/new',
                params: { deckId, deckName: name.trim() || deck.name },
              } as Href)
            }
          />
        ) : null}
        {editable ? (
          <PrimaryButton
            label="Añadir tarjeta existente"
            variant="secondary"
            disabled={saving}
            onPress={() => setPickerOpen(true)}
          />
        ) : null}
        {cardsError ? <FeedbackBanner message={cardsError} onRetry={retry} /> : null}
      </View>
    </View>
  ) : null;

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
        CellRendererComponent={editable ? DeckReorderCell : undefined}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load('refresh')}
            tintColor={theme.text}
            colors={[theme.text]}
          />
        }
        ListHeaderComponent={listHeader ?? undefined}
        ListFooterComponent={pinSaveActions ? undefined : (saveActions ?? undefined)}
        ListEmptyComponent={
          cardsError || cards === null ? undefined : (
            <ThemedView style={styles.empty}>
              <ThemedText>Este mazo no tiene tarjetas</ThemedText>
              {editable ? null : (
                <PrimaryButton
                  label="Nueva tarjeta"
                  onPress={() =>
                    router.push({
                      pathname: '/cards/new',
                      params: { deckId, deckName: deck?.name ?? '' },
                    } as Href)
                  }
                />
              )}
            </ThemedView>
          )
        }
        renderItem={({ item, index }) => (
          <FlashcardRow
            card={item}
            index={index}
            onInspect={() => router.push(`/cards/${item.id}` as Href)}
            onEdit={editable ? () => router.push(`/cards/${item.id}/edit` as Href) : undefined}
            linked={!detachedIds.has(item.id)}
            onToggleLink={editable ? () => toggleLink(item.id) : undefined}
          />
        )}
      />
    </View>
  );

  return (
    <ThemedView style={styles.screen}>
      {loading && deck === null ? (
        <LoadingView />
      ) : error && deck === null ? (
        <ErrorView message={error} onRetry={retry} />
      ) : editable ? (
        <DeckReorderProvider
          enabled={!saving}
          count={cards?.length ?? 0}
          onCommit={moveCard}
          controls={reorderControls}
          listFrame={listFrame}>
          {list}
        </DeckReorderProvider>
      ) : (
        list
      )}
      {pinSaveActions && deck ? (
        <View
          style={[
            styles.saveBar,
            { borderTopColor: theme.line },
          ]}>
          {saveActions}
        </View>
      ) : null}
      {editable ? (
        <ExistingCardPicker
          visible={pickerOpen}
          excludedIds={(cards ?? []).map((card) => card.id)}
          onClose={() => setPickerOpen(false)}
          onAdd={addExistingCards}
        />
      ) : null}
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
  descriptionField: {
    minHeight: 120,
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
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    gap: Spacing.one,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: Spacing.one,
    paddingLeft: Spacing.two,
    paddingRight: Spacing.three,
  },
  chipLabel: {
    maxWidth: 200,
    flexShrink: 1,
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
