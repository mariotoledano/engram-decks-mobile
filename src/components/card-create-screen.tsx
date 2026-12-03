import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackLink } from '@/components/back-link';
import { AddChipButton, ChipPicker } from '@/components/chip-picker';
import { FilterChipButton, type FilterChip } from '@/components/filter-chip-box';
import { DeckIcon, TagIcon } from '@/components/icons';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getDeck, listDecks } from '@/services/decks';
import { createFlashcard, moveFlashcard } from '@/services/flashcards';
import { listTags } from '@/services/tags';
import type { Deck } from '@/types/api';
import { filterDecksByNameAndDescription } from '@/utils/decks';
import { filterTagNames, tagKey } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

const MAX_TAGS = 20;

type Picker = 'tags' | 'decks';

function routeParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export function CardCreateScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ deckId?: string; deckName?: string }>();
  const lockedDeckId = routeParam(params.deckId);
  const lockedDeckName = routeParam(params.deckName);
  const decksLocked = lockedDeckId.length > 0;
  const [tags, setTags] = useState<string[] | null>(null);
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [lockedDeckLabel, setLockedDeckLabel] = useState(lockedDeckName);
  const [rowTags, setRowTags] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [rowDeckIds, setRowDeckIds] = useState<string[]>(() => (decksLocked ? [lockedDeckId] : []));
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>(() => (decksLocked ? [lockedDeckId] : []));
  const [tagQuery, setTagQuery] = useState('');
  const [deckQuery, setDeckQuery] = useState('');
  const [picker, setPicker] = useState<Picker | null>(null);
  const [tagNotice, setTagNotice] = useState<string | null>(null);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [saving, setSaving] = useState(false);
  const [tagsError, setTagsError] = useState<string | null>(null);
  const [decksError, setDecksError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const matchingTags = useMemo(() => filterTagNames(tags ?? [], tagQuery), [tags, tagQuery]);
  const selectedTagKeys = useMemo(() => new Set(selectedTags.map(tagKey)), [selectedTags]);
  const visibleTags = useMemo(() => {
    const rest = matchingTags.filter((tag) => !selectedTagKeys.has(tagKey(tag)));
    return [...selectedTags, ...rest];
  }, [matchingTags, selectedTagKeys, selectedTags]);
  const matchingDecks = useMemo(
    () => filterDecksByNameAndDescription(decks ?? [], deckQuery),
    [decks, deckQuery],
  );
  const selectedDeckIdSet = useMemo(() => new Set(selectedDeckIds), [selectedDeckIds]);
  const visibleDecks = useMemo(() => {
    const selected = selectedDeckIds.flatMap((id) => {
      const deck = decks?.find((item) => item.id === id);
      return deck ? [deck] : [];
    });
    const rest = matchingDecks.filter((deck) => !selectedDeckIdSet.has(deck.id));
    return [...selected, ...rest];
  }, [decks, matchingDecks, selectedDeckIdSet, selectedDeckIds]);
  const tagEmptyLabel =
    tags === null ? 'Cargando etiquetas…' : tags.length === 0 ? 'No hay etiquetas' : 'Nada coincide con la búsqueda';
  const deckEmptyLabel =
    decks === null ? 'Cargando mazos…' : decks.length === 0 ? 'No hay mazos' : 'Nada coincide con la búsqueda';
  const tagChips = useMemo<FilterChip[]>(
    () =>
      visibleTags.map((tag) => ({
        key: tagKey(tag),
        label: tag,
        selected: selectedTagKeys.has(tagKey(tag)),
        accessibilityLabel: `Etiqueta ${tag}`,
      })),
    [selectedTagKeys, visibleTags],
  );
  const deckChips = useMemo<FilterChip[]>(
    () =>
      visibleDecks.map((deck) => ({
        key: deck.id,
        label: deck.name,
        selected: selectedDeckIdSet.has(deck.id),
        accessibilityLabel: `Mazo ${deck.name}`,
      })),
    [selectedDeckIdSet, visibleDecks],
  );
  const rowDecks = useMemo(
    () =>
      rowDeckIds.flatMap((id) => {
        const deck = decks?.find((item) => item.id === id);
        return deck ? [{ id, name: deck.name }] : [];
      }),
    [decks, rowDeckIds],
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Nueva tarjeta',
      headerBackVisible: false,
      headerLeft: () => <BackLink />,
    });
  }, [navigation]);

  const loadCatalogs = useCallback(async () => {
    const [tagsResult, decksResult] = await Promise.allSettled([
      listTags(),
      decksLocked ? Promise.resolve([] as Deck[]) : listDecks(),
    ]);
    if (tagsResult.status === 'fulfilled') {
      setTags(tagsResult.value);
      setTagsError(null);
    } else {
      setTagsError(requestErrorMessage(tagsResult.reason));
    }
    if (!decksLocked) {
      if (decksResult.status === 'fulfilled') {
        setDecks(decksResult.value);
        setDecksError(null);
      } else {
        setDecksError(requestErrorMessage(decksResult.reason));
      }
      return;
    }
    if (lockedDeckName.length > 0) {
      setLockedDeckLabel(lockedDeckName);
      return;
    }
    try {
      const deck = await getDeck(lockedDeckId);
      setLockedDeckLabel(deck.name);
    } catch (requestError) {
      setDecksError(requestErrorMessage(requestError));
    }
  }, [decksLocked, lockedDeckId, lockedDeckName]);

  useEffect(() => {
    void loadCatalogs();
  }, [loadCatalogs]);

  const openPicker = useCallback(
    (next: Picker) => {
      if (next === 'decks' && decksLocked) {
        return;
      }
      if (next === 'tags') {
        setTagQuery('');
        setTagNotice(null);
      } else {
        setDeckQuery('');
      }
      setPicker(next);
    },
    [decksLocked],
  );

  const toggleTag = useCallback(
    (key: string) => {
      if (saving) {
        return;
      }
      const tag = rowTags.find((item) => tagKey(item) === key) ?? visibleTags.find((item) => tagKey(item) === key);
      if (!tag) {
        return;
      }
      const alreadySelected = selectedTags.some((item) => tagKey(item) === key);
      if (!alreadySelected && selectedTags.length >= MAX_TAGS) {
        setTagNotice('Puedes asignar como máximo 20 etiquetas.');
        return;
      }
      setTagNotice(null);
      setRowTags((current) => (current.some((item) => tagKey(item) === key) ? current : [...current, tag]));
      setSelectedTags((current) =>
        alreadySelected ? current.filter((item) => tagKey(item) !== key) : [...current, tag],
      );
    },
    [rowTags, saving, selectedTags, visibleTags],
  );

  const toggleDeck = useCallback(
    (id: string) => {
      if (saving || decksLocked) {
        return;
      }
      const known = rowDeckIds.includes(id) || visibleDecks.some((deck) => deck.id === id);
      if (!known) {
        return;
      }
      const alreadySelected = selectedDeckIds.includes(id);
      setRowDeckIds((current) => (current.includes(id) ? current : [...current, id]));
      setSelectedDeckIds((current) => (alreadySelected ? current.filter((item) => item !== id) : [...current, id]));
    },
    [decksLocked, rowDeckIds, saving, selectedDeckIds, visibleDecks],
  );

  const save = useCallback(async () => {
    const nextFront = front.trim();
    const nextBack = back.trim();
    if (nextFront.length === 0 || nextBack.length === 0) {
      setNotice('El anverso y el reverso no pueden estar vacíos.');
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const created = await createFlashcard({
        front: nextFront,
        back: nextBack,
        deckIds: decksLocked ? [lockedDeckId] : selectedDeckIds,
        tags: selectedTags,
      });
      if (decksLocked) {
        try {
          await moveFlashcard(lockedDeckId, created.id, 0);
        } catch {
          router.back();
          return;
        }
      }
      router.back();
    } catch (requestError) {
      setNotice(requestErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }, [back, decksLocked, front, lockedDeckId, selectedDeckIds, selectedTags]);

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, Spacing.three) }]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.section}>
          <ThemedText type="heading">Anverso</ThemedText>
          <TextInput
            value={front}
            onChangeText={setFront}
            editable={!saving}
            multiline
            textAlignVertical="top"
            accessibilityLabel="Anverso"
            style={[styles.editor, { color: theme.text, borderColor: theme.line, backgroundColor: theme.backgroundElement }]}
          />
        </View>
        <View style={styles.section}>
          <ThemedText type="heading">Reverso</ThemedText>
          <TextInput
            value={back}
            onChangeText={setBack}
            editable={!saving}
            multiline
            textAlignVertical="top"
            accessibilityLabel="Reverso"
            style={[styles.editor, { color: theme.text, borderColor: theme.line, backgroundColor: theme.backgroundElement }]}
          />
        </View>
        <View style={styles.section}>
          <ThemedText type="heading">Etiquetas</ThemedText>
          <View style={styles.chips}>
            {rowTags.map((tag) => (
              <FilterChipButton
                key={tagKey(tag)}
                chip={{
                  key: tagKey(tag),
                  label: tag,
                  selected: selectedTagKeys.has(tagKey(tag)),
                  accessibilityLabel: `Etiqueta ${tag}`,
                }}
                Icon={TagIcon}
                onPress={toggleTag}
              />
            ))}
            <AddChipButton label="Añadir etiquetas" disabled={saving} onPress={() => openPicker('tags')} />
          </View>
        </View>
        <View style={styles.section}>
          <ThemedText type="heading">Mazos</ThemedText>
          <View style={styles.chips}>
            {decksLocked ? (
              <FilterChipButton
                chip={{
                  key: lockedDeckId,
                  label: lockedDeckLabel || 'Mazo',
                  selected: true,
                  accessibilityLabel: `Mazo ${lockedDeckLabel || 'Mazo'}`,
                }}
                Icon={DeckIcon}
                interactive={false}
                onPress={toggleDeck}
              />
            ) : (
              rowDecks.map((deck) => (
                <FilterChipButton
                  key={deck.id}
                  chip={{
                    key: deck.id,
                    label: deck.name,
                    selected: selectedDeckIdSet.has(deck.id),
                    accessibilityLabel: `Mazo ${deck.name}`,
                  }}
                  Icon={DeckIcon}
                  onPress={toggleDeck}
                />
              ))
            )}
            {decksLocked ? null : (
              <AddChipButton label="Añadir mazos" disabled={saving} onPress={() => openPicker('decks')} />
            )}
          </View>
          {decksLocked && decksError ? <ThemedText themeColor="danger">{decksError}</ThemedText> : null}
        </View>
        {notice ? (
          <ThemedText themeColor="danger" style={styles.notice}>
            {notice}
          </ThemedText>
        ) : null}
        <PrimaryButton label="Guardar" loading={saving} onPress={() => void save()} />
        <PrimaryButton label="Volver sin guardar" variant="secondary" disabled={saving} onPress={() => router.back()} />
      </ScrollView>
      <ChipPicker
        visible={picker === 'tags'}
        closeLabel="Cerrar etiquetas"
        onClose={() => setPicker(null)}
        query={tagQuery}
        onQueryChange={setTagQuery}
        placeholder="Buscar etiquetas"
        searchLabel="Buscar etiquetas"
        clearLabel="Borrar búsqueda de etiquetas"
        chips={tagChips}
        Icon={TagIcon}
        emptyLabel={tagEmptyLabel}
        error={tags === null ? tagsError : null}
        onPress={toggleTag}
        onRetry={() => void loadCatalogs()}
        notice={tagNotice}
      />
      {decksLocked ? null : (
        <ChipPicker
          visible={picker === 'decks'}
          closeLabel="Cerrar mazos"
          onClose={() => setPicker(null)}
          query={deckQuery}
          onQueryChange={setDeckQuery}
          placeholder="Buscar mazos"
          searchLabel="Buscar mazos"
          clearLabel="Borrar búsqueda de mazos"
          chips={deckChips}
          Icon={DeckIcon}
          emptyLabel={deckEmptyLabel}
          error={decks === null ? decksError : null}
          onPress={toggleDeck}
          onRetry={() => void loadCatalogs()}
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  section: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
  },
  editor: {
    minHeight: 120,
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    lineHeight: 24,
  },
  notice: {
    textAlign: 'center',
  },
});
