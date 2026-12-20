import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilterChipBox, type FilterChip } from '@/components/filter-chip-box';
import { ArrowLeftIcon, TagIcon } from '@/components/icons';
import { NEW_TAG_CHIP_KEY, NewTagDialog, newTagChip } from '@/components/new-tag-dialog';
import { PrimaryButton } from '@/components/primary-button';
import { SearchField } from '@/components/search-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HeaderBackIconSize, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { listTags } from '@/services/tags';
import type { TagAssignChange } from '@/utils/assign-tags';
import { filterTagNames, findTagByKey, tagKey } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

interface TagAssignScreenProps {
  visible: boolean;
  hint: string;
  assignedTags?: readonly string[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (change: TagAssignChange) => void;
}

export function TagAssignScreen({
  visible,
  hint,
  assignedTags = [],
  busy,
  error,
  onClose,
  onSave,
}: TagAssignScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const wasVisible = useRef(false);
  const initialTags = useRef<string[]>([]);
  const [catalog, setCatalog] = useState<string[] | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [creatingTag, setCreatingTag] = useState(false);
  const catalogTags = useMemo(
    () => filterTagNames([...(catalog ?? []), ...assignedTags, ...selectedTags, ...draftTags], ''),
    [assignedTags, catalog, draftTags, selectedTags],
  );
  const matchingTags = useMemo(() => filterTagNames(catalogTags, query), [catalogTags, query]);
  const selectedTagKeys = useMemo(() => new Set(selectedTags.map(tagKey)), [selectedTags]);
  const visibleTags = useMemo(() => {
    const rest = matchingTags.filter((tag) => !selectedTagKeys.has(tagKey(tag)));
    return [...selectedTags, ...rest];
  }, [matchingTags, selectedTagKeys, selectedTags]);
  const chips = useMemo<FilterChip[]>(() => {
    const chosen = selectedTags.map((tag) => ({
      key: tagKey(tag),
      label: tag,
      selected: true,
      accessibilityLabel: `Etiqueta ${tag}`,
    }));
    const others = visibleTags
      .filter((tag) => !selectedTagKeys.has(tagKey(tag)))
      .map((tag) => ({
        key: tagKey(tag),
        label: tag,
        selected: false,
        accessibilityLabel: `Etiqueta ${tag}`,
      }));
    return [...chosen, newTagChip(), ...others];
  }, [selectedTagKeys, selectedTags, visibleTags]);
  const emptyLabel =
    catalog === null && catalogTags.length === 0
      ? 'Cargando etiquetas…'
      : catalogTags.length === 0
        ? 'No hay etiquetas'
        : 'Nada coincide con la búsqueda';

  const loadTags = useCallback(async () => {
    try {
      setCatalog(await listTags());
      setCatalogError(null);
    } catch (reason: unknown) {
      setCatalogError(requestErrorMessage(reason));
    }
  }, []);

  useEffect(() => {
    if (visible && !wasVisible.current) {
      const initial = filterTagNames([...assignedTags], '');
      initialTags.current = initial;
      setQuery('');
      setSelectedTags(initial);
      setDraftTags(initial);
      setCreatingTag(false);
      void loadTags();
    }
    wasVisible.current = visible;
  }, [assignedTags, loadTags, visible]);

  const close = useCallback(() => {
    if (busy) {
      return;
    }
    if (creatingTag) {
      setCreatingTag(false);
      return;
    }
    onClose();
  }, [busy, creatingTag, onClose]);

  const toggleTag = useCallback(
    (key: string) => {
      if (busy) {
        return;
      }
      if (key === NEW_TAG_CHIP_KEY) {
        setCreatingTag(true);
        return;
      }
      const tag = findTagByKey(selectedTags, key) ?? findTagByKey(visibleTags, key);
      if (!tag) {
        return;
      }
      const alreadySelected = selectedTags.some((item) => tagKey(item) === key);
      setSelectedTags((current) =>
        alreadySelected ? current.filter((item) => tagKey(item) !== key) : [...current, tag],
      );
    },
    [busy, selectedTags, visibleTags],
  );

  const createTag = useCallback(
    (tag: string) => {
      if (busy) {
        return;
      }
      const key = tagKey(tag);
      setDraftTags((current) => (findTagByKey(current, key) ? current : [...current, tag]));
      setSelectedTags((current) => (current.some((item) => tagKey(item) === key) ? current : [...current, tag]));
      setCreatingTag(false);
    },
    [busy],
  );

  const save = useCallback(() => {
    if (busy) {
      return;
    }
    const initialKeys = new Set(initialTags.current.map(tagKey));
    const selectedKeys = new Set(selectedTags.map(tagKey));
    onSave({
      adding: selectedTags.filter((tag) => !initialKeys.has(tagKey(tag))),
      removing: initialTags.current.filter((tag) => !selectedKeys.has(tagKey(tag))),
    });
  }, [busy, onSave, selectedTags]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={close}>
      <ThemedView style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            hitSlop={8}
            onPress={close}
            style={[styles.back, Platform.OS === 'web' ? styles.webPointer : null]}>
            <ArrowLeftIcon color={theme.text} size={HeaderBackIconSize} />
          </Pressable>
          <ThemedText accessibilityRole="header" numberOfLines={1} style={styles.title}>
            Etiquetas
          </ThemedText>
        </View>
        <View style={styles.body}>
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar etiquetas"
            accessibilityLabel="Buscar etiquetas"
            clearLabel="Borrar búsqueda de etiquetas"
          />
          {catalogError ? (
            <View style={styles.banner}>
              <ThemedText>{catalogError}</ThemedText>
              <Pressable accessibilityRole="button" onPress={() => void loadTags()}>
                <ThemedText type="linkPrimary">Reintentar</ThemedText>
              </Pressable>
            </View>
          ) : null}
          <FilterChipBox
            fill
            chips={chips}
            Icon={TagIcon}
            emptyLabel={emptyLabel}
            onPress={toggleTag}
          />
          {error ? <ThemedText themeColor="danger">{error}</ThemedText> : null}
        </View>
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
          <PrimaryButton label="Guardar" loading={busy} onPress={save} />
          <PrimaryButton label="Volver" variant="secondary" disabled={busy} onPress={close} />
        </View>
        {creatingTag ? (
          <NewTagDialog
            hosted
            visible
            existingTags={catalogTags}
            onClose={() => setCreatingTag(false)}
            onCreate={createTag}
          />
        ) : null}
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  back: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webPointer: {
    cursor: 'pointer',
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontSize: Platform.OS === 'ios' ? 17 : Platform.OS === 'android' ? 20 : 18,
    lineHeight: Platform.OS === 'ios' ? 22 : Platform.OS === 'android' ? 26 : 24,
    fontWeight: Platform.OS === 'ios' ? '700' : '500',
  },
  body: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  banner: {
    gap: Spacing.two,
  },
  footer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
});
