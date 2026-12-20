import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { BackLink } from '@/components/back-link';
import { AddChipButton } from '@/components/chip-picker';
import { ErrorView } from '@/components/error-view';
import { FilterChipButton } from '@/components/filter-chip-box';
import { DeckIcon, TagIcon } from '@/components/icons';
import { LoadingView } from '@/components/loading-view';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useCatalogPickerResult } from '@/hooks/use-catalog-picker';
import { useTheme } from '@/hooks/use-theme';
import { listDecks } from '@/services/decks';
import { getFlashcard, updateFlashcard } from '@/services/flashcards';
import type { Deck } from '@/types/api';
import { MAX_TAGS } from '@/utils/assign-tags';
import type { PickedDeck } from '@/utils/catalog-picker';
import { tagKey } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

const MISSING_DECK_LABEL = 'Mazo no disponible';

function routeParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function deckSelection(ids: readonly string[], decks: readonly Deck[]): PickedDeck[] {
  return ids.map((id) => ({
    id,
    name: decks.find((deck) => deck.id === id)?.name ?? MISSING_DECK_LABEL,
  }));
}

export default function EditCardScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ cardId: string }>();
  const cardId = routeParam(params.cardId);
  const formReady = useRef(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedDecks, setSelectedDecks] = useState<PickedDeck[]>([]);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decksError, setDecksError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { openTags, openDecks } = useCatalogPickerResult((pending) => {
    if (pending.kind === 'tags') {
      setSelectedTags(pending.tags);
      return;
    }
    setSelectedDecks(pending.decks);
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Edición de tarjeta',
      headerBackVisible: false,
      headerLeft: () => <BackLink />,
    });
  }, [navigation]);

  const loadCard = useCallback(async () => {
    setLoading(true);
    try {
      const [cardResult, decksResult] = await Promise.allSettled([getFlashcard(cardId), listDecks()]);
      if (cardResult.status === 'fulfilled') {
        if (!formReady.current) {
          const card = cardResult.value;
          const knownDecks = decksResult.status === 'fulfilled' ? decksResult.value : [];
          setFront(card.front);
          setBack(card.back);
          setSelectedTags(card.tags ?? []);
          setSelectedDecks(deckSelection(card.deckIds ?? [], knownDecks));
          formReady.current = true;
        }
        setError(null);
      } else {
        setError(requestErrorMessage(cardResult.reason));
      }
      if (decksResult.status === 'fulfilled') {
        setDecksError(null);
      } else {
        setDecksError(requestErrorMessage(decksResult.reason));
      }
    } finally {
      setLoading(false);
    }
  }, [cardId]);

  useEffect(() => {
    void loadCard();
  }, [loadCard]);

  const removeTag = useCallback(
    (key: string) => {
      if (saving) {
        return;
      }
      setSelectedTags((current) => current.filter((tag) => tagKey(tag) !== key));
    },
    [saving],
  );

  const removeDeck = useCallback(
    (id: string) => {
      if (saving) {
        return;
      }
      setSelectedDecks((current) => current.filter((deck) => deck.id !== id));
    },
    [saving],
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
      await updateFlashcard(cardId, {
        front: nextFront,
        back: nextBack,
        deckIds: selectedDecks.map((deck) => deck.id),
        tags: selectedTags,
      });
      router.back();
    } catch (requestError) {
      setNotice(requestErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }, [back, cardId, front, selectedDecks, selectedTags]);

  return (
    <ThemedView style={styles.screen}>
      {loading && !formReady.current ? (
        <LoadingView />
      ) : error && !formReady.current ? (
        <ErrorView message={error} onRetry={() => void loadCard()} />
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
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
                onPress={() => openTags(selectedTags, MAX_TAGS)}
              />
            </View>
          </View>
          <View style={styles.section}>
            <ThemedText type="heading">Mazos</ThemedText>
            <View style={styles.chips}>
              {selectedDecks.map((deck) => (
                <FilterChipButton
                  key={deck.id}
                  chip={{
                    key: deck.id,
                    label: deck.name,
                    selected: true,
                    accessibilityLabel: `Mazo ${deck.name}`,
                  }}
                  Icon={DeckIcon}
                  onPress={removeDeck}
                />
              ))}
              <AddChipButton label="Añadir mazos" disabled={saving} onPress={() => openDecks(selectedDecks)} />
            </View>
            {decksError ? <ThemedText themeColor="danger">{decksError}</ThemedText> : null}
          </View>
          {notice ? (
            <ThemedText themeColor="danger" style={styles.notice}>
              {notice}
            </ThemedText>
          ) : null}
          <PrimaryButton label="Guardar" loading={saving} onPress={() => void save()} />
          <PrimaryButton label="Volver sin guardar" variant="secondary" disabled={saving} onPress={() => router.back()} />
        </ScrollView>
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
    paddingBottom: Spacing.three,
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
