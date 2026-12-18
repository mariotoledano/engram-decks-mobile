import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { BackLink } from '@/components/back-link';
import { AddChipButton } from '@/components/chip-picker';
import { FilterChipButton } from '@/components/filter-chip-box';
import { DeckIcon, TagIcon } from '@/components/icons';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useCatalogPickerResult } from '@/hooks/use-catalog-picker';
import { useTheme } from '@/hooks/use-theme';
import { getDeck } from '@/services/decks';
import { queueFreeStudyCard } from '@/services/free-study-save';
import { createFlashcard, moveFlashcard } from '@/services/flashcards';
import { MAX_TAGS } from '@/utils/assign-tags';
import type { PickedDeck } from '@/utils/catalog-picker';
import { tagKey } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

function routeParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export function CardCreateScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ deckId?: string; deckName?: string; freeStudySave?: string }>();
  const lockedDeckId = routeParam(params.deckId);
  const lockedDeckName = routeParam(params.deckName);
  const freeStudySave = routeParam(params.freeStudySave) === '1';
  const decksLocked = lockedDeckId.length > 0 || freeStudySave;
  const [lockedDeckLabel, setLockedDeckLabel] = useState(
    freeStudySave ? lockedDeckName || 'Estudio libre' : lockedDeckName,
  );
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedDecks, setSelectedDecks] = useState<PickedDeck[]>([]);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [saving, setSaving] = useState(false);
  const [decksError, setDecksError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { openTags, openDecks } = useCatalogPickerResult((pending) => {
    if (pending.kind === 'tags') {
      setSelectedTags(pending.tags);
      return;
    }
    if (!decksLocked) {
      setSelectedDecks(pending.decks);
    }
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Nueva tarjeta',
      headerBackVisible: false,
      headerLeft: () => <BackLink />,
    });
  }, [navigation]);

  useEffect(() => {
    if (!decksLocked || freeStudySave || lockedDeckName.length > 0) {
      return;
    }

    let active = true;
    void getDeck(lockedDeckId).then(
      (deck) => {
        if (active) {
          setLockedDeckLabel(deck.name);
          setDecksError(null);
        }
      },
      (requestError: unknown) => {
        if (active) {
          setDecksError(requestErrorMessage(requestError));
        }
      },
    );
    return () => {
      active = false;
    };
  }, [decksLocked, freeStudySave, lockedDeckId, lockedDeckName]);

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
      if (saving || decksLocked) {
        return;
      }
      setSelectedDecks((current) => current.filter((deck) => deck.id !== id));
    },
    [decksLocked, saving],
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
        deckIds: freeStudySave ? [] : decksLocked ? [lockedDeckId] : selectedDecks.map((deck) => deck.id),
        tags: selectedTags,
      });
      if (freeStudySave) {
        queueFreeStudyCard(created);
      } else if (lockedDeckId.length > 0) {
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
  }, [back, decksLocked, freeStudySave, front, lockedDeckId, selectedDecks, selectedTags]);

  return (
    <ThemedView style={styles.screen}>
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
            {decksLocked ? (
              <FilterChipButton
                chip={{
                  key: freeStudySave ? 'estudio-libre' : lockedDeckId,
                  label: lockedDeckLabel || 'Mazo',
                  selected: true,
                  accessibilityLabel: freeStudySave
                    ? lockedDeckLabel || 'Estudio libre'
                    : `Mazo ${lockedDeckLabel || 'Mazo'}`,
                }}
                Icon={DeckIcon}
                interactive={false}
                onPress={removeDeck}
              />
            ) : (
              selectedDecks.map((deck) => (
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
              ))
            )}
            {decksLocked ? null : (
              <AddChipButton label="Añadir mazos" disabled={saving} onPress={() => openDecks(selectedDecks)} />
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
