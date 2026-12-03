import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import {
  CoverImageFrame,
  selectCoverImageFile,
  type CoverImageFrameHandle,
  type CoverImageSource,
} from '@/components/cover-picker';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { DeckCoverColors, DeckCoverFrame, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { DeckCover } from '@/types/api';

interface DeckCoverEditorProps {
  cover: DeckCover;
  disabled?: boolean;
  onChange: (cover: DeckCover) => void;
  onColumnLayout?: (height: number) => void;
}

export interface DeckCoverEditorHandle {
  resolveCover: () => Promise<DeckCover | null>;
}

type CoverStep = { kind: 'saved'; cover: DeckCover } | { kind: 'draft'; source: CoverImageSource };

function sameCover(left: DeckCover | undefined, right: DeckCover | undefined): boolean {
  return left?.type === right?.type && left?.value === right?.value;
}

function coverColor(cover: DeckCover, fallback: string): string {
  if (cover.type === 'COLOR' && /^#[0-9A-Fa-f]{6}$/.test(cover.value)) {
    return cover.value;
  }
  return fallback;
}

function DeckCoverBanner({ cover }: { cover: DeckCover }) {
  const theme = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = cover.type === 'IMAGE' && Boolean(cover.value) && !imageFailed;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Portada del mazo"
      style={[styles.cover, { backgroundColor: coverColor(cover, theme.accent), borderColor: theme.line }]}>
      {showImage ? (
        <Image
          accessible={false}
          source={{ uri: cover.value }}
          style={styles.coverImage}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
        />
      ) : null}
    </View>
  );
}

export const DeckCoverEditor = forwardRef<DeckCoverEditorHandle, DeckCoverEditorProps>(function DeckCoverEditor(
  { cover, disabled = false, onChange, onColumnLayout },
  ref,
) {
  const theme = useTheme();
  const frameRef = useRef<CoverImageFrameHandle>(null);
  const [history, setHistory] = useState<CoverStep[]>([{ kind: 'saved', cover }]);
  const [index, setIndex] = useState(0);
  const historyRef = useRef(history);
  const indexRef = useRef(index);
  const [notice, setNotice] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  historyRef.current = history;
  indexRef.current = index;
  const step = history[index] ?? { kind: 'saved' as const, cover };
  const selectedColor = step.kind === 'saved' && step.cover.type === 'COLOR' ? step.cover.value.toUpperCase() : null;
  const busy = disabled || picking;

  useEffect(() => {
    const current = historyRef.current[indexRef.current];
    if (current?.kind === 'draft') {
      return;
    }
    if (current?.kind === 'saved' && sameCover(current.cover, cover)) {
      return;
    }
    const next = [{ kind: 'saved' as const, cover }];
    historyRef.current = next;
    indexRef.current = 0;
    setHistory(next);
    setIndex(0);
  }, [cover]);

  const reportColumn = useCallback(
    (event: LayoutChangeEvent) => {
      onColumnLayout?.(Math.round(event.nativeEvent.layout.height));
    },
    [onColumnLayout],
  );

  const push = useCallback((next: CoverStep) => {
    const nextHistory = [...historyRef.current.slice(0, indexRef.current + 1), next];
    const nextIndex = nextHistory.length - 1;
    historyRef.current = nextHistory;
    indexRef.current = nextIndex;
    setHistory(nextHistory);
    setIndex(nextIndex);
  }, []);

  const undo = useCallback(() => {
    if (busy || indexRef.current <= 0) {
      return;
    }
    const nextIndex = indexRef.current - 1;
    indexRef.current = nextIndex;
    setIndex(nextIndex);
    const previous = historyRef.current[nextIndex];
    if (previous?.kind === 'saved') {
      onChange(previous.cover);
    }
  }, [busy, onChange]);

  const pickImage = useCallback(async () => {
    if (busy) {
      return;
    }
    setNotice(null);
    setPicking(true);
    const selected = await selectCoverImageFile();
    setPicking(false);
    if (selected.status === 'cancelled') {
      return;
    }
    if (selected.status === 'error') {
      setNotice(selected.message);
      return;
    }
    push({ kind: 'draft', source: { uri: selected.uri, width: selected.width, height: selected.height } });
  }, [busy, push]);

  const chooseColor = (value: string) => {
    if (busy) {
      return;
    }
    setNotice(null);
    setColorOpen(false);
    const next = { type: 'COLOR' as const, value };
    const current = historyRef.current[indexRef.current];
    if (current?.kind === 'saved' && sameCover(current.cover, next)) {
      return;
    }
    push({ kind: 'saved', cover: next });
    onChange(next);
  };

  useImperativeHandle(
    ref,
    () => ({
      resolveCover: async () => {
        const current = historyRef.current[indexRef.current];
        if (!current || current.kind === 'saved') {
          return current?.kind === 'saved' ? current.cover : cover;
        }
        try {
          const value = await frameRef.current?.exportCover();
          if (!value) {
            setNotice('No se ha podido preparar la portada.');
            return null;
          }
          return { type: 'IMAGE', value };
        } catch (error) {
          setNotice(error instanceof Error ? error.message : 'No se ha podido preparar la portada.');
          return null;
        }
      },
    }),
    [cover],
  );

  return (
    <View style={styles.column} onLayout={reportColumn}>
      {step.kind === 'draft' ? (
        <CoverImageFrame key={step.source.uri} ref={frameRef} source={step.source} disabled={disabled} />
      ) : (
        <DeckCoverBanner key={`${step.cover.type}:${step.cover.value}`} cover={step.cover} />
      )}
      {notice ? (
        <ThemedText type="small" themeColor="danger">
          {notice}
        </ThemedText>
      ) : null}
      <View style={styles.actions}>
        <PrimaryButton label="Imagen" variant="secondary" loading={picking} disabled={disabled} onPress={() => void pickImage()} />
        <PrimaryButton
          label="Color"
          variant="secondary"
          disabled={busy}
          onPress={() => {
            setNotice(null);
            setColorOpen(true);
          }}
        />
        <PrimaryButton label="Deshacer" variant="secondary" disabled={busy || index === 0} onPress={undo} />
      </View>
      <Modal visible={colorOpen} transparent animationType="fade" onRequestClose={() => setColorOpen(false)}>
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar colores"
            onPress={() => setColorOpen(false)}
            style={styles.backdrop}
          />
          <View style={[styles.dialog, { backgroundColor: theme.background, borderColor: theme.line }]}>
            <ThemedText type="heading">Color</ThemedText>
            <View style={styles.swatches}>
              {DeckCoverColors.map((item) => {
                const selected = selectedColor === item.value;
                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="button"
                    accessibilityLabel={item.name}
                    accessibilityState={{ selected }}
                    onPress={() => chooseColor(item.value)}
                    style={({ pressed }) => [
                      styles.swatchFrame,
                      {
                        borderColor: selected ? theme.text : 'transparent',
                        backgroundColor: theme.background,
                        opacity: pressed ? 0.7 : 1,
                      },
                      Platform.OS === 'web' ? styles.webPointer : null,
                    ]}>
                    <View style={[styles.swatch, { backgroundColor: item.value, borderColor: theme.line }]} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  column: {
    width: DeckCoverFrame.width,
    alignSelf: 'flex-start',
    gap: Spacing.two,
  },
  cover: {
    width: DeckCoverFrame.width,
    height: DeckCoverFrame.height,
    borderWidth: 1,
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  coverImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  actions: {
    gap: Spacing.two,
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
    maxWidth: 360,
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  swatchFrame: {
    borderWidth: 2,
    borderRadius: 999,
    padding: 3,
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
  },
  webPointer: {
    cursor: 'pointer',
  },
});
