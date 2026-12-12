import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dataModeLabel, getDataMode, setDataMode, type DataMode } from '@/services/data-mode';
import { libraryIdFromName } from '@/services/local/library-format';
import {
  createLibrary,
  exportActiveLibrary,
  getActiveLibraryId,
  importLibrary,
  isPickerCancel,
  listLibraryIds,
  selectLibrary,
} from '@/services/local/library-sync';

const OPTIONS: { id: DataMode; label: string }[] = [
  { id: 'local', label: 'Local' },
  { id: 'remote', label: 'Servidor' },
];

export default function SettingsScreen() {
  const theme = useTheme();
  const [mode, setMode] = useState(getDataMode);
  const [libraries, setLibraries] = useState<string[]>([]);
  const [activeLibrary, setActiveLibrary] = useState<string | null>(null);
  const [libraryName, setLibraryName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const refreshLibraries = useCallback(() => {
    if (getDataMode() !== 'local') {
      setLibraries([]);
      setActiveLibrary(null);
      return;
    }
    setLibraries(listLibraryIds());
    setActiveLibrary(getActiveLibraryId());
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshLibraries();
    }, [refreshLibraries]),
  );

  const run = (task: () => Promise<unknown>) => {
    if (savingRef.current) {
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setError(null);
    setNotice(null);
    void task()
      .then((result) => {
        setNotice(typeof result === 'string' ? result : null);
      })
      .catch((caught: unknown) => {
        if (isPickerCancel(caught)) {
          return;
        }
        setError(caught instanceof Error ? caught.message : 'No se pudo completar la acción.');
      })
      .finally(() => {
        savingRef.current = false;
        setSaving(false);
        refreshLibraries();
      });
  };

  const choose = (next: DataMode) => {
    if (next === mode || savingRef.current) {
      return;
    }
    setMode(next);
    run(async () => {
      try {
        await setDataMode(next);
      } catch (caught) {
        setMode(getDataMode());
        throw caught;
      }
    });
  };

  const folderName = libraryIdFromName(libraryName);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <ThemedText type="heading">Datos</ThemedText>
      <ThemedText themeColor="textSecondary">
        Local y servidor son dos copias separadas. Lo que crees, edites o borres en una no cambia la otra.
      </ThemedText>
      <ThemedView accessibilityRole="tablist" style={styles.options}>
        {OPTIONS.map((option) => {
          const selected = mode === option.id;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="tab"
              accessibilityState={{ selected, disabled: saving }}
              disabled={saving}
              onPress={() => choose(option.id)}
              style={[
                styles.option,
                {
                  backgroundColor: selected ? theme.backgroundSelected : theme.backgroundElement,
                  borderColor: theme.line,
                },
              ]}>
              <ThemedText type="smallBold">{option.label}</ThemedText>
            </Pressable>
          );
        })}
      </ThemedView>
      <ThemedText themeColor="textSecondary">Ahora mismo: {dataModeLabel(mode)}</ThemedText>

      {mode === 'local' ? (
        <>
          <ThemedText type="heading">Biblioteca</ThemedText>
          <ThemedText themeColor="textSecondary">
            Cada biblioteca es una carpeta con decks.json y flashcards.json. La activa se carga en el teléfono y cada
            cambio se guarda en esos archivos.
          </ThemedText>
          {libraries.map((id) => {
            const selected = id === activeLibrary;
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: saving }}
                disabled={saving}
                onPress={() => {
                  if (selected) {
                    return;
                  }
                  run(async () => {
                    await selectLibrary(id);
                    return `Biblioteca ${id} activa.`;
                  });
                }}
                style={[
                  styles.library,
                  {
                    backgroundColor: selected ? theme.backgroundSelected : theme.backgroundElement,
                    borderColor: theme.line,
                  },
                ]}>
                <ThemedText type="smallBold">{id}</ThemedText>
                {selected ? <ThemedText type="small">Activa</ThemedText> : null}
              </Pressable>
            );
          })}
          <TextInput
            value={libraryName}
            onChangeText={setLibraryName}
            placeholder="Nombre de la biblioteca"
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="Nombre de la biblioteca"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!saving}
            onSubmitEditing={() => {
              if (folderName.length === 0) {
                return;
              }
              run(async () => {
                const id = await createLibrary(libraryName);
                setLibraryName('');
                return `Biblioteca ${id} creada.`;
              });
            }}
            style={[
              styles.input,
              {
                color: theme.text,
                backgroundColor: theme.backgroundElement,
                borderColor: theme.line,
              },
            ]}
          />
          {folderName.length > 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Carpeta: {folderName}
            </ThemedText>
          ) : null}
          <PrimaryButton
            label="Crear biblioteca"
            disabled={saving || folderName.length === 0}
            onPress={() => {
              run(async () => {
                const id = await createLibrary(libraryName);
                setLibraryName('');
                return `Biblioteca ${id} creada.`;
              });
            }}
          />
          <View style={styles.actions}>
            <View style={styles.action}>
              <PrimaryButton
                label="Importar"
                variant="secondary"
                disabled={saving}
                onPress={() => {
                  run(async () => {
                    const id = await importLibrary();
                    return `Biblioteca ${id} importada.`;
                  });
                }}
              />
            </View>
            <View style={styles.action}>
              <PrimaryButton
                label="Exportar"
                variant="secondary"
                disabled={saving || activeLibrary == null}
                onPress={() => {
                  run(async () => {
                    await exportActiveLibrary();
                    return 'Biblioteca exportada.';
                  });
                }}
              />
            </View>
          </View>
        </>
      ) : null}

      {notice ? <ThemedText themeColor="textSecondary">{notice}</ThemedText> : null}
      {error ? <ThemedText themeColor="danger">{error}</ThemedText> : null}
    </ScrollView>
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
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.five,
  },
  options: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  option: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  library: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.two,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    ...Platform.select({
      web: { outlineWidth: 0 },
      default: {},
    }),
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  action: {
    flex: 1,
  },
});
