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
  getApiBaseUrl,
  getSavedServerUrl,
  normalizeServerUrl,
  probeServer,
  saveServerUrl,
} from '@/services/server-url';
import { downloadServerLibrary } from '@/services/library-download';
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
  const [panel, setPanel] = useState<DataMode>(getDataMode);
  const [serverInput, setServerInput] = useState(() => getSavedServerUrl() ?? getApiBaseUrl() ?? '');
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
    if (savingRef.current || next === panel) {
      return;
    }
    if (next === 'remote') {
      setError(null);
      setNotice(null);
      setPanel('remote');
      setServerInput(getSavedServerUrl() ?? getApiBaseUrl() ?? '');
      return;
    }
    setError(null);
    setNotice(null);
    setPanel('local');
    if (mode === 'local') {
      return;
    }
    setMode('local');
    run(async () => {
      try {
        await setDataMode('local');
      } catch (caught) {
        const current = getDataMode();
        setMode(current);
        setPanel(current);
        throw caught;
      }
    });
  };

  const connect = () => {
    run(async () => {
      const normalized = normalizeServerUrl(serverInput);
      if (!normalized.ok) {
        throw new Error(normalized.message);
      }
      await probeServer(normalized.url);
      await saveServerUrl(normalized.url);
      try {
        await setDataMode('remote');
      } catch (caught) {
        const current = getDataMode();
        setMode(current);
        setPanel(current);
        throw caught;
      }
      setMode('remote');
      setPanel('remote');
      setServerInput(normalized.url);
      return `Conectado a ${normalized.url}.`;
    });
  };

  const fileId = libraryIdFromName(libraryName);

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
          const selected = panel === option.id;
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

      {panel === 'remote' ? (
        <>
          <ThemedText type="heading">Servidor</ThemedText>
          <ThemedText themeColor="textSecondary">
            Dirección que imprime el backend al arrancar. El teléfono y el ordenador tienen que estar en la misma
            Wi-Fi. Si omites el puerto, se usa el 8080.
          </ThemedText>
          <TextInput
            value={serverInput}
            onChangeText={setServerInput}
            placeholder="192.168.1.20"
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="Dirección del servidor"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            editable={!saving}
            onSubmitEditing={connect}
            style={[
              styles.input,
              {
                color: theme.text,
                backgroundColor: theme.backgroundElement,
                borderColor: theme.line,
              },
            ]}
          />
          <PrimaryButton
            label="Conectar"
            disabled={saving || serverInput.trim().length === 0}
            onPress={connect}
          />
          <PrimaryButton
            label="Descargar biblioteca"
            variant="secondary"
            disabled={saving || serverInput.trim().length === 0}
            onPress={() => {
              run(async () => {
                const filename = await downloadServerLibrary(serverInput);
                return `Archivo ${filename} listo.`;
              });
            }}
          />
        </>
      ) : null}

      {panel === 'local' ? (
        <>
          <ThemedText type="heading">Biblioteca</ThemedText>
          <ThemedText themeColor="textSecondary">
            Cada biblioteca es un archivo JSON con el nombre, los mazos y las tarjetas. La activa se carga en el
            teléfono y cada cambio se guarda en ese archivo. En la web, si ya lo habías importado, impórtalo otra vez
            para que el navegador pueda escribir en el archivo.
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
              if (fileId.length === 0) {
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
          {fileId.length > 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Archivo: {fileId}.json
            </ThemedText>
          ) : null}
          <PrimaryButton
            label="Crear biblioteca"
            disabled={saving || fileId.length === 0}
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
