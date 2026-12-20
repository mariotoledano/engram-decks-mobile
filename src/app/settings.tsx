import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';

import { IconButton } from '@/components/icon-button';
import { CopyIcon, DownloadIcon, EditSheetIcon, PlugIcon, ShareIcon, TrashIcon } from '@/components/icons';
import { ConfirmDeleteDialog } from '@/components/list-action-bar';
import { PrimaryButton } from '@/components/primary-button';
import { selectedLift } from '@/components/selection-chrome';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getDataMode, setDataMode } from '@/services/data-mode';
import { libraryIdFromName } from '@/services/local/library-format';
import {
  forgetServerUrl,
  getApiBaseUrl,
  getSavedServerUrl,
  listServerHistory,
  normalizeServerUrl,
  probeServer,
  saveServerUrl,
} from '@/services/server-url';
import { downloadServerLibrary } from '@/services/library-download';
import {
  copyLibrary,
  createLibrary,
  deleteLibrary,
  exportLibrary,
  getActiveLibraryId,
  importLibrary,
  isPickerCancel,
  listLibraryIds,
  renameLibrary,
  selectLibrary,
} from '@/services/local/library-sync';

type Dialog = 'server' | 'create' | 'edit' | null;

export default function SettingsScreen() {
  const theme = useTheme();
  const [mode, setMode] = useState(getDataMode);
  const [savedUrl, setSavedUrl] = useState(getSavedServerUrl);
  const [selectServerOnConnect, setSelectServerOnConnect] = useState(false);
  const [serverInput, setServerInput] = useState(() => getSavedServerUrl() ?? getApiBaseUrl() ?? '');
  const [serverHistory, setServerHistory] = useState<string[]>(() => listServerHistory());
  const [libraries, setLibraries] = useState<string[]>([]);
  const [activeLibrary, setActiveLibrary] = useState<string | null>(null);
  const [libraryName, setLibraryName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const busyRef = useRef<string | null>(null);

  const refreshLibraries = useCallback(() => {
    setLibraries(listLibraryIds());
    setActiveLibrary(getActiveLibraryId());
    setMode(getDataMode());
    setSavedUrl(getSavedServerUrl());
    setServerHistory(listServerHistory());
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshLibraries();
    }, [refreshLibraries]),
  );

  const run = (key: string, task: () => Promise<unknown>, inDialog = false) => {
    if (busyRef.current) {
      return;
    }
    busyRef.current = key;
    setBusy(key);
    setError(null);
    setDialogError(null);
    void task()
      .catch((caught: unknown) => {
        if (isPickerCancel(caught)) {
          return;
        }
        const message = caught instanceof Error ? caught.message : 'No se pudo completar la acción.';
        if (inDialog) {
          setDialogError(message);
          return;
        }
        setError(message);
      })
      .finally(() => {
        busyRef.current = null;
        setBusy(null);
        refreshLibraries();
      });
  };

  const ensureLocal = async () => {
    if (getDataMode() === 'local') {
      return;
    }
    await setDataMode('local');
    setMode('local');
  };

  const chooseLocalLibrary = (id: string) => {
    if (mode === 'local' && id === activeLibrary) {
      return;
    }
    run(`library:${id}`, async () => {
      await ensureLocal();
      await selectLibrary(id);
    });
  };

  const openServer = (selectOnConnect: boolean) => {
    if (busyRef.current) {
      return;
    }
    setDialogError(null);
    setSelectServerOnConnect(selectOnConnect);
    setServerInput(getSavedServerUrl() ?? getApiBaseUrl() ?? '');
    setServerHistory(listServerHistory());
    setDialog('server');
  };

  const openCreate = () => {
    if (busyRef.current) {
      return;
    }
    setDialogError(null);
    setLibraryName('');
    setEditingId(null);
    setDialog('create');
  };

  const openEdit = (id: string) => {
    if (busyRef.current) {
      return;
    }
    setDialogError(null);
    setEditingId(id);
    setLibraryName(id);
    setDialog('edit');
  };

  const closeDialog = () => {
    if (busyRef.current) {
      return;
    }
    setDialog(null);
    setDialogError(null);
    setEditingId(null);
  };

  const connectTo = (raw: string, inDialog: boolean, selectServer: boolean) => {
    run(
      'connect',
      async () => {
        const normalized = normalizeServerUrl(raw);
        if (!normalized.ok) {
          throw new Error(normalized.message);
        }
        await probeServer(normalized.url);
        await saveServerUrl(normalized.url);
        setSavedUrl(normalized.url);
        setServerInput(normalized.url);
        if (selectServer) {
          try {
            await setDataMode('remote');
          } catch (caught) {
            setMode(getDataMode());
            throw caught;
          }
          setMode('remote');
        } else if (getDataMode() === 'remote') {
          await setDataMode('local');
          setMode('local');
        }
        setDialog(null);
      },
      inDialog,
    );
  };

  const fileId = libraryIdFromName(libraryName);
  const working = busy !== null;
  const usingServer = mode === 'remote';
  const serverConnected = savedUrl != null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      {error && pendingDelete == null && dialog == null ? <FeedbackBanner message={error} /> : null}

      <View style={styles.block}>
        <ThemedText type="heading">Bibliotecas</ThemedText>
        <LibraryCard
          title="Servidor Engram Decks"
          subtitle="Datos del servidor"
          selected={usingServer}
          busy={busy === 'connect'}
          disabled={working}
          onPress={() => {
            if (usingServer) {
              return;
            }
            if (!serverConnected || savedUrl == null) {
              openServer(true);
              return;
            }
            connectTo(savedUrl, false, true);
          }}>
          <IconButton
            icon={DownloadIcon}
            accessibilityLabel="Descargar biblioteca del servidor"
            disabled={working || savedUrl == null}
            onPress={() => {
              if (savedUrl == null) {
                return;
              }
              run('download', async () => {
                await downloadServerLibrary(savedUrl);
              });
            }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={serverConnected ? 'Conectado' : 'Conectar'}
            disabled={working}
            onPress={() => openServer(false)}
            style={({ pressed }) => [
              styles.plug,
              {
                borderColor: theme.line,
                backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
              },
              Platform.OS === 'web' ? styles.webPressable : null,
            ]}>
            {busy === 'connect' ? (
              <ActivityIndicator color={theme.accent} size="small" />
            ) : (
              <PlugIcon color={serverConnected ? theme.moss : theme.danger} connected={serverConnected} size={18} />
            )}
            <ThemedText type="smallBold" style={{ color: serverConnected ? theme.moss : theme.text }}>
              {serverConnected ? 'Conectado' : 'Conectar'}
            </ThemedText>
          </Pressable>
        </LibraryCard>

        {libraries.map((id) => {
          const selected = !usingServer && id === activeLibrary;
          return (
            <LibraryCard
              key={id}
              title={id}
              subtitle="En este dispositivo"
              selected={selected}
              busy={busy === `library:${id}`}
              disabled={working}
              onPress={() => chooseLocalLibrary(id)}>
              <IconButton
                icon={ShareIcon}
                accessibilityLabel={`Compartir ${id}`}
                disabled={working}
                onPress={() => {
                  run(`share:${id}`, async () => {
                    await exportLibrary(id);
                  });
                }}
              />
              <IconButton
                icon={CopyIcon}
                accessibilityLabel={`Copiar ${id}`}
                disabled={working}
                onPress={() => {
                  run(`copy:${id}`, async () => {
                    await copyLibrary(id);
                  });
                }}
              />
              <IconButton
                icon={EditSheetIcon}
                accessibilityLabel={`Editar ${id}`}
                disabled={working}
                onPress={() => openEdit(id)}
              />
              <IconButton
                icon={TrashIcon}
                accessibilityLabel={`Borrar ${id}`}
                disabled={working}
                onPress={() => setPendingDelete(id)}
              />
            </LibraryCard>
          );
        })}
      </View>

      <View style={styles.actions}>
        <PrimaryButton label="Nueva biblioteca" disabled={working} onPress={openCreate} />
        <PrimaryButton
          label="Importar biblioteca"
          variant="secondary"
          loading={busy === 'import'}
          disabled={working}
          onPress={() => {
            run('import', async () => {
              await ensureLocal();
              await importLibrary();
            });
          }}
        />
      </View>

      <FormDialog
        visible={dialog === 'server'}
        title="Conectar al servidor"
        busy={busy === 'connect'}
        error={dialogError}
        onClose={closeDialog}
        primaryLabel="Conectar"
        primaryDisabled={serverInput.trim().length === 0}
        onPrimary={() => connectTo(serverInput, true, selectServerOnConnect)}>
        <ThemedText type="small" themeColor="textSecondary">
          La dirección que imprime el backend al arrancar. Misma Wi-Fi. Si omites el puerto, se usa el 8080.
        </ThemedText>
        <SettingsField
          value={serverInput}
          onChangeText={setServerInput}
          placeholder="192.168.1.20"
          accessibilityLabel="Dirección del servidor"
          keyboardType="url"
          editable={busy !== 'connect'}
          onSubmitEditing={() => connectTo(serverInput, true, selectServerOnConnect)}
        />
        {serverHistory.length > 0 ? (
          <View style={styles.history}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Direcciones anteriores
            </ThemedText>
            {serverHistory.map((url) => (
              <View key={url} style={[styles.historyRow, { borderColor: theme.line }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Usar ${url}`}
                  disabled={busy === 'connect'}
                  onPress={() => setServerInput(url)}
                  style={({ pressed }) => [
                    styles.historyMain,
                    pressed ? { backgroundColor: theme.backgroundSelected } : null,
                    Platform.OS === 'web' ? styles.webPressable : null,
                  ]}>
                  <ThemedText numberOfLines={1} ellipsizeMode="middle">
                    {url}
                  </ThemedText>
                </Pressable>
                <IconButton
                  icon={TrashIcon}
                  accessibilityLabel={`Borrar ${url}`}
                  disabled={busy === 'connect'}
                  onPress={() => {
                    void forgetServerUrl(url).then(() => setServerHistory(listServerHistory()));
                  }}
                />
              </View>
            ))}
          </View>
        ) : null}
      </FormDialog>

      <FormDialog
        visible={dialog === 'create' || dialog === 'edit'}
        title={dialog === 'edit' ? 'Editar biblioteca' : 'Nueva biblioteca'}
        busy={busy === 'create' || busy === 'edit'}
        error={dialogError}
        onClose={closeDialog}
        primaryLabel={dialog === 'edit' ? 'Guardar' : 'Crear'}
        primaryDisabled={fileId.length === 0}
        onPrimary={() => {
          if (dialog === 'edit' && editingId != null) {
            const currentId = editingId;
            run(
              'edit',
              async () => {
                await renameLibrary(currentId, libraryName);
                setDialog(null);
                setEditingId(null);
              },
              true,
            );
            return;
          }
          run(
            'create',
            async () => {
              await ensureLocal();
              await createLibrary(libraryName);
              setLibraryName('');
              setDialog(null);
            },
            true,
          );
        }}>
        <SettingsField
          value={libraryName}
          onChangeText={setLibraryName}
          placeholder="Nombre de la biblioteca"
          accessibilityLabel="Nombre de la biblioteca"
          editable={busy !== 'create' && busy !== 'edit'}
          onSubmitEditing={() => {
            if (fileId.length === 0) {
              return;
            }
            if (dialog === 'edit' && editingId != null) {
              const currentId = editingId;
              run(
                'edit',
                async () => {
                  await renameLibrary(currentId, libraryName);
                  setDialog(null);
                  setEditingId(null);
                },
                true,
              );
              return;
            }
            run(
              'create',
              async () => {
                await ensureLocal();
                await createLibrary(libraryName);
                setLibraryName('');
                setDialog(null);
              },
              true,
            );
          }}
        />
        {fileId.length > 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            Archivo: {fileId}.json
          </ThemedText>
        ) : null}
      </FormDialog>

      <ConfirmDeleteDialog
        visible={pendingDelete != null}
        title="Borrar biblioteca"
        message={
          pendingDelete == null
            ? ''
            : `¿Seguro que quieres borrar «${pendingDelete}»? Se perderán sus mazos y tarjetas en este dispositivo.`
        }
        confirmLabel="Borrar"
        busy={busy === 'delete'}
        error={pendingDelete != null ? error : null}
        onCancel={() => {
          if (busy === 'delete') {
            return;
          }
          setPendingDelete(null);
          setError(null);
        }}
        onConfirm={() => {
          if (pendingDelete == null) {
            return;
          }
          const id = pendingDelete;
          run('delete', async () => {
            await deleteLibrary(id);
            setPendingDelete(null);
          });
        }}
      />
    </ScrollView>
  );
}

function LibraryCard({
  title,
  subtitle,
  selected,
  busy,
  disabled,
  onPress,
  children,
}: {
  title: string;
  subtitle: string;
  selected: boolean;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const theme = useTheme();

  return (
    <View style={styles.entry}>
      <ThemedView
        type={selected ? 'backgroundSelected' : 'backgroundElement'}
        style={[styles.library, selected ? selectedLift : null]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={selected ? `${title}, biblioteca en uso` : title}
          accessibilityState={{ selected, disabled, busy }}
          disabled={disabled}
          onPress={onPress}
          style={({ pressed }) => [
            styles.libraryMain,
            pressed && !disabled ? { opacity: 0.85 } : null,
            Platform.OS === 'web' ? styles.webPressable : null,
          ]}>
          <View style={[styles.stripe, { backgroundColor: selected ? theme.accent : 'transparent' }]} />
          <View style={styles.libraryCopy}>
            <ThemedText numberOfLines={1} style={styles.libraryName}>
              {title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} ellipsizeMode="middle">
              {subtitle}
            </ThemedText>
          </View>
          {busy ? <ActivityIndicator color={theme.accent} size="small" /> : null}
        </Pressable>
        <View style={styles.tools}>{children}</View>
      </ThemedView>
    </View>
  );
}

function FormDialog({
  visible,
  title,
  busy,
  error,
  onClose,
  primaryLabel,
  primaryDisabled,
  onPrimary,
  children,
}: {
  visible: boolean;
  title: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  primaryLabel: string;
  primaryDisabled: boolean;
  onPrimary: () => void;
  children: ReactNode;
}) {
  const theme = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => (busy ? undefined : onClose())}>
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          disabled={busy}
          onPress={onClose}
          style={styles.backdrop}
        />
        <View style={[styles.dialog, { backgroundColor: theme.background, borderColor: theme.line }]}>
          <ThemedText type="heading">{title}</ThemedText>
          {children}
          {error ? <ThemedText themeColor="danger">{error}</ThemedText> : null}
          <View style={styles.dialogActions}>
            <View style={styles.dialogAction}>
              <PrimaryButton
                label={primaryLabel}
                loading={busy}
                disabled={busy || primaryDisabled}
                onPress={onPrimary}
              />
            </View>
            <View style={styles.dialogAction}>
              <PrimaryButton label="Volver" variant="secondary" disabled={busy} onPress={onClose} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function FeedbackBanner({ message }: { message: string }) {
  const theme = useTheme();

  return (
    <View style={[styles.feedback, { backgroundColor: theme.backgroundElement, borderColor: theme.danger }]}>
      <ThemedText themeColor="danger">{message}</ThemedText>
    </View>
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
  block: {
    gap: Spacing.three,
  },
  entry: {
    overflow: 'visible',
  },
  library: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  libraryMain: {
    flex: 1,
    minWidth: 0,
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  stripe: {
    width: 4,
  },
  libraryCopy: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    gap: Spacing.half,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  libraryName: {
    fontWeight: '600',
  },
  tools: {
    flexDirection: 'row',
    flexShrink: 0,
    alignItems: 'center',
    gap: Spacing.one,
    paddingRight: Spacing.two,
    paddingVertical: Spacing.two,
  },
  plug: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  actions: {
    gap: Spacing.two,
  },
  history: {
    gap: Spacing.two,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  historyMain: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  feedback: {
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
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
    maxHeight: '90%',
  },
  dialogActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  dialogAction: {
    flex: 1,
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
  webPressable: {
    cursor: 'pointer',
  },
});
