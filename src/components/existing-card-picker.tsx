import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { FlashcardRow } from '@/components/flashcard-row';
import { PrimaryButton } from '@/components/primary-button';
import { SearchField } from '@/components/search-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { listFlashcards } from '@/services/flashcards';
import type { Flashcard } from '@/types/api';
import { compareFlashcardsByRecent, searchFlashcards } from '@/utils/flashcards';
import { requestErrorMessage } from '@/utils/request-feedback';

interface ExistingCardPickerProps {
  visible: boolean;
  excludedIds: string[];
  onClose: () => void;
  onAdd: (cards: Flashcard[]) => void;
}

export function ExistingCardPicker({ visible, excludedIds, onClose, onAdd }: ExistingCardPickerProps) {
  const theme = useTheme();
  const [catalog, setCatalog] = useState<Flashcard[] | null>(null);
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const excluded = useMemo(() => new Set(excludedIds), [excludedIds]);
  const available = useMemo(
    () => searchFlashcards((catalog ?? []).filter((card) => !excluded.has(card.id)), query),
    [catalog, excluded, query],
  );
  const emptyLabel =
    catalog === null
      ? 'Cargando tarjetas…'
      : catalog.length === 0
        ? 'No hay tarjetas'
        : available.length === 0 && query.trim().length === 0
          ? 'No hay más tarjetas para añadir'
          : 'Nada coincide con la búsqueda';

  useEffect(() => {
    if (!visible) {
      return;
    }
    setQuery('');
    setSelectedIds(new Set());
    let cancelled = false;
    setLoading(true);
    setError(null);
    listFlashcards()
      .then((cards) => {
        if (!cancelled) {
          setCatalog([...cards].sort(compareFlashcardsByRecent));
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setCatalog([]);
          setError(requestErrorMessage(reason));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  const toggleSelected = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const addSelected = () => {
    if (selectedIds.size === 0 || catalog === null) {
      return;
    }
    const visible = available.filter((card) => selectedIds.has(card.id));
    const visibleIds = new Set(visible.map((card) => card.id));
    const hidden = [...selectedIds].flatMap((id) => {
      if (visibleIds.has(id)) {
        return [];
      }
      const card = catalog.find((item) => item.id === id);
      return card ? [card] : [];
    });
    const picked = [...visible, ...hidden];
    if (picked.length === 0) {
      return;
    }
    onAdd(picked);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.gestureRoot}>
        <View style={styles.modalRoot}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} style={styles.backdrop} />
        <View style={[styles.dialog, { backgroundColor: theme.background, borderColor: theme.line }]}>
          <ThemedText type="heading">Añadir tarjeta existente</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Se añadirán al principio del mazo al guardar.
          </ThemedText>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar tarjetas"
            accessibilityLabel="Buscar tarjetas"
            clearLabel="Borrar búsqueda de tarjetas"
          />
          {error ? <ThemedText themeColor="danger">{error}</ThemedText> : null}
          <View style={styles.listFrame}>
            {loading && catalog === null ? (
              <View style={styles.loading}>
                <ActivityIndicator color={theme.text} />
              </View>
            ) : (
              <FlatList
                data={available}
                extraData={selectedIds}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.list}
                ListEmptyComponent={<ThemedText themeColor="textSecondary">{emptyLabel}</ThemedText>}
                renderItem={({ item }) => (
                  <FlashcardRow
                    card={item}
                    tapAction="select"
                    selected={selectedIds.has(item.id)}
                    onPress={() => toggleSelected(item.id)}
                  />
                )}
              />
            )}
          </View>
          <View style={styles.actions}>
            <View style={styles.action}>
              <PrimaryButton label="Añadir" disabled={selectedIds.size === 0} onPress={addSelected} />
            </View>
            <View style={styles.action}>
              <PrimaryButton label="Cerrar" variant="secondary" onPress={onClose} />
            </View>
          </View>
        </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  gestureRoot: {
    flex: 1,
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
    maxWidth: 640,
    height: '80%',
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  action: {
    flex: 1,
  },
  listFrame: {
    flex: 1,
    minHeight: 0,
  },
  list: {
    gap: Spacing.three,
    flexGrow: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
