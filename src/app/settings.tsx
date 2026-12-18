import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';

import { CheckIcon } from '@/components/icons';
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
  const [busy, setBusy] = useState<string | null>(null);
  const busyRef = useRef<string | null>(null);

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

  const run = (key: string, task: () => Promise<unknown>) => {
    if (busyRef.current) {
      return;
    }
    busyRef.current = key;
    setBusy(key);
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
        busyRef.current = null;
        setBusy(null);
        refreshLibraries();
      });
  };

  const choose = (next: DataMode) => {
    if (busyRef.current || next === panel) {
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
    run('mode', async () => {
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
    run('connect', async () => {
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

  const create = () => {
    if (fileId.length === 0) {
      return;
    }
    run('create', async () => {
      const id = await createLibrary(libraryName);
      setLibraryName('');
      return `Biblioteca ${id} creada.`;
    });
  };
  const working = busy !== null;
  const activeUrl = mode === 'remote' ? getSavedServerUrl() : null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <View style={styles.section}>
        <View style={styles.copy}>
          <ThemedText type="heading">Origen de los datos</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Local y servidor no se mezclan. Cambiar de uno a otro no copia mazos ni tarjetas.
          </ThemedText>
        </View>
        <View
          accessibilityRole="tablist"
          style={[styles.segment, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
          {OPTIONS.map((option) => {
            const selected = panel === option.id;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="tab"
                accessibilityState={{ selected, disabled: working }}
                disabled={working}
                onPress={() => choose(option.id)}
                style={({ pressed }) => [
                  styles.segmentItem,
                  {
                    backgroundColor: selected
                      ? pressed
                        ? theme.accentPressed
                        : theme.accent
                      : pressed
                        ? theme.backgroundSelected
                        : 'transparent',
                  },
                  Platform.OS === 'web' ? styles.webPressable : null,
                ]}>
                <ThemedText style={{ color: selected ? theme.onAccent : theme.text, fontWeight: '600' }}>
                  {option.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.status}>
          {busy === 'mode' ? (
            <ActivityIndicator color={theme.moss} size="small" />
          ) : (
            <View style={[styles.dot, { backgroundColor: theme.moss }]} />
          )}
          <ThemedText type="small" numberOfLines={1} ellipsizeMode="middle" style={styles.statusText}>
            En uso: {activeUrl ?? dataModeLabel(mode)}
          </ThemedText>
        </View>
        {panel === 'remote' && mode !== 'remote' ? (
          <ThemedText type="small" themeColor="textSecondary">
            Sigues en local hasta que la conexión funcione.
          </ThemedText>
        ) : null}
      </View>

      <FeedbackBanner notice={notice} error={error} />

      {panel === 'remote' ? (
        <>
          <View style={styles.section}>
            <View style={styles.copy}>
              <ThemedText type="heading">Servidor</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                La dirección que imprime el backend al arrancar. Misma Wi-Fi. Si omites el puerto, se usa el 8080.
              </ThemedText>
            </View>
            <SettingsCard>
              <View style={styles.cardBody}>
                <SettingsField
                  value={serverInput}
                  onChangeText={setServerInput}
                  placeholder="192.168.1.20"
                  accessibilityLabel="Dirección del servidor"
                  keyboardType="url"
                  editable={!working}
                  onSubmitEditing={connect}
                />
                <PrimaryButton
                  label="Conectar"
                  loading={busy === 'connect'}
                  disabled={working || serverInput.trim().length === 0}
                  onPress={connect}
                />
              </View>
            </SettingsCard>
          </View>

          <View style={styles.section}>
            <View style={styles.copy}>
              <ThemedText type="heading">Copia</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Guarda el archivo del servidor para importarlo después. No cambia la biblioteca local.
              </ThemedText>
            </View>
            <SettingsCard>
              <View style={styles.cardBody}>
                <PrimaryButton
                  label="Descargar biblioteca"
                  variant="secondary"
                  loading={busy === 'download'}
                  disabled={working || serverInput.trim().length === 0}
                  onPress={() => {
                    run('download', async () => {
                      const filename = await downloadServerLibrary(serverInput);
                      return `Archivo ${filename} listo.`;
                    });
                  }}
                />
              </View>
            </SettingsCard>
          </View>
        </>
      ) : (
        <>
          <View style={styles.section}>
            <View style={styles.copy}>
              <ThemedText type="heading">Bibliotecas</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                La marcada es la que se abre al estudiar.
              </ThemedText>
            </View>
            <SettingsCard>
              {libraries.length === 0 ? (
                <View style={styles.cardBody}>
                  <ThemedText themeColor="textSecondary">No hay bibliotecas en este dispositivo.</ThemedText>
                </View>
              ) : (
                libraries.map((id, index) => {
                  const selected = id === activeLibrary;
                  const rowBusy = busy === `library:${id}`;
                  return (
                    <View key={id}>
                      {index > 0 ? <View style={[styles.rule, { backgroundColor: theme.line }]} /> : null}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={selected ? `${id}, biblioteca activa` : id}
                        accessibilityState={{ selected, disabled: working }}
                        disabled={working}
                        onPress={() => {
                          if (selected) {
                            return;
                          }
                          run(`library:${id}`, async () => {
                            await selectLibrary(id);
                            return `Biblioteca ${id} activa.`;
                          });
                        }}
                        style={({ pressed }) => [
                          styles.library,
                          {
                            backgroundColor:
                              selected || pressed ? theme.backgroundSelected : theme.backgroundElement,
                          },
                          Platform.OS === 'web' ? styles.webPressable : null,
                        ]}>
                        <ThemedText numberOfLines={1} style={styles.libraryName}>
                          {id}
                        </ThemedText>
                        {rowBusy ? (
                          <ActivityIndicator color={theme.accent} size="small" />
                        ) : selected ? (
                          <CheckIcon color={theme.accent} size={18} />
                        ) : null}
                      </Pressable>
                    </View>
                  );
                })
              )}
            </SettingsCard>
          </View>

          <View style={styles.section}>
            <View style={styles.copy}>
              <ThemedText type="heading">Archivo</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {Platform.OS === 'web'
                  ? 'En el navegador, importa otra vez un archivo si quieres guardar los cambios en él.'
                  : 'El archivo incluye el nombre, los mazos y las tarjetas.'}
              </ThemedText>
            </View>
            <SettingsCard>
              <View style={styles.cardBody}>
                <SettingsField
                  value={libraryName}
                  onChangeText={setLibraryName}
                  placeholder="Nombre de la biblioteca"
                  accessibilityLabel="Nombre de la biblioteca"
                  editable={!working}
                  onSubmitEditing={create}
                />
                {fileId.length > 0 ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    Archivo: {fileId}.json
                  </ThemedText>
                ) : null}
                <PrimaryButton
                  label="Crear biblioteca"
                  loading={busy === 'create'}
                  disabled={working || fileId.length === 0}
                  onPress={create}
                />
                <View style={[styles.actions, styles.actionsSplit, { borderTopColor: theme.line }]}>
                  <View style={styles.action}>
                    <PrimaryButton
                      label="Importar"
                      variant="secondary"
                      loading={busy === 'import'}
                      disabled={working}
                      onPress={() => {
                        run('import', async () => {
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
                      loading={busy === 'export'}
                      disabled={working || activeLibrary == null}
                      onPress={() => {
                        run('export', async () => {
                          await exportActiveLibrary();
                          return 'Biblioteca exportada.';
                        });
                      }}
                    />
                  </View>
                </View>
              </View>
            </SettingsCard>
          </View>
        </>
      )}
    </ScrollView>
  );
}

function FeedbackBanner({ notice, error }: { notice: string | null; error: string | null }) {
  const theme = useTheme();
  const message = error ?? notice;
  if (message == null) {
    return null;
  }
  const tone = error ? theme.danger : theme.moss;

  return (
    <View style={[styles.feedback, { backgroundColor: theme.backgroundElement, borderColor: tone }]}>
      <ThemedText themeColor={error ? 'danger' : 'text'}>{message}</ThemedText>
    </View>
  );
}

function SettingsCard({ children }: { children: ReactNode }) {
  const theme = useTheme();

  return (
    <ThemedView type="backgroundElement" style={[styles.card, { borderColor: theme.line }]}>
      {children}
    </ThemedView>
  );
}

function SettingsField({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  editable = true,
  keyboardType = 'default',
  onSubmitEditing,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  accessibilityLabel: string;
  editable?: boolean;
  keyboardType?: 'default' | 'url';
  onSubmitEditing?: () => void;
}) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={theme.textSecondary}
      accessibilityLabel={accessibilityLabel}
      autoCapitalize="none"
      autoCorrect={false}
      keyboardType={keyboardType}
      editable={editable}
      returnKeyType="go"
      onSubmitEditing={onSubmitEditing}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        styles.input,
        {
          color: theme.text,
          backgroundColor: theme.background,
          borderColor: focused ? theme.accent : theme.line,
        },
        focused ? focusRing(theme.accent) : null,
      ]}
    />
  );
}

function focusRing(accent: string): ViewStyle {
  return (
    Platform.select<ViewStyle>({
      web: { boxShadow: `0 0 0 3px ${accent}33` },
      default: {},
    }) ?? {}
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
    gap: Spacing.four,
    paddingBottom: Spacing.five,
  },
  section: {
    gap: Spacing.two,
  },
  copy: {
    gap: Spacing.one,
  },
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.one,
    gap: Spacing.one,
  },
  segmentItem: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    flex: 1,
    minWidth: 0,
  },
  card: {
    borderWidth: 1,
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  cardBody: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  library: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.two,
  },
  libraryName: {
    flex: 1,
    minWidth: 0,
    fontWeight: '600',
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
  rule: {
    height: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  actionsSplit: {
    borderTopWidth: 1,
    paddingTop: Spacing.three,
    marginTop: Spacing.one,
  },
  action: {
    flex: 1,
  },
  feedback: {
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  webPressable: {
    cursor: 'pointer',
  },
});
