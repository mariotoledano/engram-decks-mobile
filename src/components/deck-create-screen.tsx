import { router, useNavigation } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { BackLink } from '@/components/back-link';
import { DeckCoverEditor, type DeckCoverEditorHandle } from '@/components/deck-cover-editor';
import { FilterChipBox, FilterChipButton, type FilterChip } from '@/components/filter-chip-box';
import { PlusIcon, TagIcon } from '@/components/icons';
import { PrimaryButton } from '@/components/primary-button';
import { SearchField } from '@/components/search-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DEFAULT_DECK_COVER_COLOR, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { createDeck } from '@/services/decks';
import { listTags } from '@/services/tags';
import type { DeckCover } from '@/types/api';
import { MAX_DECK_TAGS } from '@/utils/assign-tags';
import { filterTagNames, tagKey } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

const NAME_MAX_LENGTH = 120;
const DESCRIPTION_MAX_LENGTH = 2000;
const TAG_PICKER_HEIGHT = 180;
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
  const [rowTags, setRowTags] = useState<string[]>([DEFAULT_TAG]);
  const [selectedTags, setSelectedTags] = useState<string[]>([DEFAULT_TAG]);
  const [catalog, setCatalog] = useState<string[] | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [tagQuery, setTagQuery] = useState('');
  const [tagNotice, setTagNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const matchingTags = useMemo(() => filterTagNames(catalog ?? [], tagQuery), [catalog, tagQuery]);
  const selectedTagKeys = useMemo(() => new Set(selectedTags.map(tagKey)), [selectedTags]);
  const visibleTags = useMemo(() => {
    const rest = matchingTags.filter((tag) => !selectedTagKeys.has(tagKey(tag)));
    return [...selectedTags, ...rest];
  }, [matchingTags, selectedTagKeys, selectedTags]);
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
  const tagEmptyLabel =
    catalog === null ? 'Cargando etiquetas…' : catalog.length === 0 ? 'No hay etiquetas' : 'Nada coincide con la búsqueda';

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Nuevo mazo',
      headerBackVisible: false,
      headerLeft: () => <BackLink />,
    });
  }, [navigation]);

  const loadTags = useCallback(async () => {
    try {
      setCatalog(await listTags());
      setCatalogError(null);
    } catch (requestError) {
      setCatalogError(requestErrorMessage(requestError));
    }
  }, []);

  useEffect(() => {
    void loadTags();
  }, [loadTags]);

  const openTags = useCallback(() => {
    setTagQuery('');
    setTagNotice(null);
    setTagsOpen(true);
  }, []);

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
      if (!alreadySelected && selectedTags.length >= MAX_DECK_TAGS) {
        setTagNotice(`Puedes asignar como máximo ${MAX_DECK_TAGS} etiquetas.`);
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Añadir etiquetas"
              disabled={saving}
              onPress={openTags}
              hitSlop={6}
              style={({ pressed }) => [
                styles.addTag,
                {
                  borderColor: theme.line,
                  backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
                },
                Platform.OS === 'web' ? styles.webPointer : null,
              ]}>
              <PlusIcon color={theme.text} size={16} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
      <Modal visible={tagsOpen} transparent animationType="fade" onRequestClose={() => setTagsOpen(false)}>
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar etiquetas"
            onPress={() => setTagsOpen(false)}
            style={styles.backdrop}
          />
          <View style={[styles.dialog, { backgroundColor: theme.background, borderColor: theme.line }]}>
            <SearchField
              value={tagQuery}
              onChange={setTagQuery}
              placeholder="Buscar etiquetas"
              accessibilityLabel="Buscar etiquetas"
              clearLabel="Borrar búsqueda de etiquetas"
            />
            <FilterChipBox
              chips={tagChips}
              Icon={TagIcon}
              emptyLabel={tagEmptyLabel}
              error={catalog === null ? catalogError : null}
              height={TAG_PICKER_HEIGHT}
              onPress={toggleTag}
              onRetry={() => void loadTags()}
            />
            {tagNotice ? <ThemedText themeColor="danger">{tagNotice}</ThemedText> : null}
          </View>
        </View>
      </Modal>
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
  addTag: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webPointer: {
    cursor: 'pointer',
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.three,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(20, 18, 16, 0.45)',
  },
  dialog: {
    zIndex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  notice: {
    textAlign: 'center',
  },
});
