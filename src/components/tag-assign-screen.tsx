import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilterChipBox, type FilterChip } from '@/components/filter-chip-box';
import { ArrowLeftIcon, TagIcon } from '@/components/icons';
import { PrimaryButton } from '@/components/primary-button';
import { SearchField } from '@/components/search-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HeaderBackIconSize, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { listTags } from '@/services/tags';
import { MAX_TAGS } from '@/utils/assign-tags';
import { filterTagNames, tagKey } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

type TagScreenMode = 'add' | 'remove';

interface TagAssignScreenProps {
  visible: boolean;
  mode: TagScreenMode;
  hint: string;
  extraTags?: readonly string[];
  maxTags?: number;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onApply: (tags: string[]) => void;
}

export function TagAssignScreen({
  visible,
  mode,
  hint,
  extraTags = [],
  maxTags = MAX_TAGS,
  busy,
  error,
  onClose,
  onApply,
}: TagAssignScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const wasVisible = useRef(false);
  const [catalog, setCatalog] = useState<string[] | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const removing = mode === 'remove';
  const catalogTags = useMemo(
    () => filterTagNames([...(removing ? extraTags : [...(catalog ?? []), ...extraTags])], ''),
    [catalog, extraTags, removing],
  );
  const matchingTags = useMemo(() => filterTagNames(catalogTags, query), [catalogTags, query]);
  const selectedTagKeys = useMemo(() => new Set(selectedTags.map(tagKey)), [selectedTags]);
  const visibleTags = useMemo(() => {
    const rest = matchingTags.filter((tag) => !selectedTagKeys.has(tagKey(tag)));
    return [...selectedTags, ...rest];
  }, [matchingTags, selectedTagKeys, selectedTags]);
  const chips = useMemo<FilterChip[]>(
    () =>
      visibleTags.map((tag) => ({
        key: tagKey(tag),
        label: tag,
        selected: selectedTagKeys.has(tagKey(tag)),
        accessibilityLabel: `Etiqueta ${tag}`,
      })),
    [selectedTagKeys, visibleTags],
  );
  const emptyLabel = removing
    ? catalogTags.length === 0
      ? 'Ninguna etiqueta para quitar'
      : 'Nada coincide con la búsqueda'
    : catalog === null && catalogTags.length === 0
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
      setQuery('');
      setSelectedTags([]);
      setNotice(null);
      if (!removing) {
        void loadTags();
      }
    }
    wasVisible.current = visible;
  }, [loadTags, removing, visible]);

  const close = useCallback(() => {
    if (busy) {
      return;
    }
    onClose();
  }, [busy, onClose]);

  const toggleTag = useCallback(
    (key: string) => {
      if (busy) {
        return;
      }
      const tag = selectedTags.find((item) => tagKey(item) === key) ?? visibleTags.find((item) => tagKey(item) === key);
      if (!tag) {
        return;
      }
      const alreadySelected = selectedTags.some((item) => tagKey(item) === key);
      if (!removing && !alreadySelected && selectedTags.length >= maxTags) {
        setNotice(`Puedes asignar como máximo ${maxTags} etiquetas.`);
        return;
      }
      setNotice(null);
      setSelectedTags((current) =>
        alreadySelected ? current.filter((item) => tagKey(item) !== key) : [...current, tag],
      );
    },
    [busy, maxTags, removing, selectedTags, visibleTags],
  );

  const apply = useCallback(() => {
    if (busy || selectedTags.length === 0) {
      return;
    }
    onApply(selectedTags);
  }, [busy, onApply, selectedTags]);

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
            {removing ? 'Quitar etiquetas' : 'Añadir etiquetas'}
          </ThemedText>
        </View>
        <View style={[styles.body, { paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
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
          <FilterChipBox
            fill
            chips={chips}
            Icon={TagIcon}
            emptyLabel={emptyLabel}
            error={chips.length === 0 && !removing ? catalogError : null}
            onPress={toggleTag}
            onRetry={() => void loadTags()}
          />
          {notice ? <ThemedText themeColor="danger">{notice}</ThemedText> : null}
          {error ? <ThemedText themeColor="danger">{error}</ThemedText> : null}
          <PrimaryButton
            label={removing ? 'Quitar' : 'Añadir'}
            loading={busy}
            disabled={selectedTags.length === 0}
            onPress={apply}
          />
        </View>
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
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
});
