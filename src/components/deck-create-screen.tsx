import { router, useNavigation } from 'expo-router';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { BackLink } from '@/components/back-link';
import { AddChipButton } from '@/components/chip-picker';
import { DeckCoverEditor, type DeckCoverEditorHandle } from '@/components/deck-cover-editor';
import { FilterChipButton } from '@/components/filter-chip-box';
import { TagIcon } from '@/components/icons';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DEFAULT_DECK_COVER_COLOR, MaxContentWidth, Spacing } from '@/constants/theme';
import { useCatalogPickerResult } from '@/hooks/use-catalog-picker';
import { useTheme } from '@/hooks/use-theme';
import { createDeck } from '@/services/decks';
import type { DeckCover } from '@/types/api';
import { MAX_DECK_TAGS } from '@/utils/assign-tags';
import { tagKey } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

const NAME_MAX_LENGTH = 120;
const DESCRIPTION_MAX_LENGTH = 2000;
const DEFAULT_TAG = 'Nuevo mazo';
const DEFAULT_COVER: DeckCover = { type: 'COLOR', value: DEFAULT_DECK_COVER_COLOR };

export function DeckCreateScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const coverEditor = useRef<DeckCoverEditorHandle>(null);
  const [cover, setCover] = useState<DeckCover>(DEFAULT_COVER);
  const [coverColumnHeight, setCoverColumnHeight] = useState(0);
  const [titleHeight, setTitleHeight] = useState(0);
  const [descriptionLabelHeight, setDescriptionLabelHeight] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([DEFAULT_TAG]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const { openTags } = useCatalogPickerResult((pending) => {
    if (pending.kind === 'tags') {
      setSelectedTags(pending.tags);
    }
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Nuevo mazo',
      headerBackVisible: false,
      headerLeft: () => <BackLink />,
    });
  }, [navigation]);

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

  const onCoverColumnLayout = useCallback((height: number) => {
    setCoverColumnHeight((current) => (current === height ? current : height));
  }, []);
  const rememberHeight = useCallback(
    (apply: (height: number) => void) => (event: { nativeEvent: { layout: { height: number } } }) => {
      const next = Math.round(event.nativeEvent.layout.height);
      apply(next);
    },
    [],
  );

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
      await createDeck({
        name: nextName,
        description: nextDescription,
        tags: selectedTags,
        cover: nextCover,
      });
      router.back();
    } catch (requestError) {
      setNotice(requestErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }, [description, name, selectedTags]);

  return (
    <ThemedView style={styles.screen}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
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
            <View style={styles.section} onLayout={rememberHeight((height) => setTitleHeight((current) => (current === height ? current : height)))}>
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
                descriptionSectionHeight > 0 ? { height: descriptionSectionHeight, maxHeight: descriptionSectionHeight } : null,
              ]}>
              <ThemedText
                type="heading"
                onLayout={rememberHeight((height) =>
                  setDescriptionLabelHeight((current) => (current === height ? current : height)),
                )}>
                Descripción
              </ThemedText>
              <TextInput
                value={description}
                onChangeText={setDescription}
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
                    : styles.descriptionField,
                  { color: theme.text, borderColor: theme.line, backgroundColor: theme.backgroundElement },
                ]}
              />
            </View>
          </View>
        </View>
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
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    gap: Spacing.three,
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
    flex: 1,
    minHeight: 0,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
  },
  notice: {
    textAlign: 'center',
  },
});
