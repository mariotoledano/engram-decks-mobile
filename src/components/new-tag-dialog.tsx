import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View, type ViewStyle } from 'react-native';

import type { FilterChip } from '@/components/filter-chip-box';
import { NewTagIcon } from '@/components/icons';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { findTagByKey, MAX_TAG_LENGTH, parseNewTag, tagKey } from '@/utils/flashcards';

export const NEW_TAG_CHIP_KEY = '__new_tag__';

export function newTagChip(): FilterChip {
  return {
    key: NEW_TAG_CHIP_KEY,
    label: 'Nueva etiqueta',
    selected: false,
    accessibilityLabel: 'Nueva etiqueta',
    Icon: NewTagIcon,
  };
}

interface NewTagDialogProps {
  visible: boolean;
  existingTags: readonly string[];
  hosted?: boolean;
  onClose: () => void;
  onCreate: (tag: string) => void;
}

export function NewTagDialog({ visible, existingTags, hosted = false, onClose, onCreate }: NewTagDialogProps) {
  const theme = useTheme();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);

  const submit = () => {
    const parsed = parseNewTag(value);
    if ('error' in parsed) {
      setError(parsed.error);
      return;
    }
    const existing = findTagByKey(existingTags, tagKey(parsed.tag));
    onCreate(existing ?? parsed.tag);
  };

  const dialog = (
    <KeyboardAvoidingView
      style={[styles.modalRoot, hosted ? styles.hosted : null]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} style={styles.backdrop} />
      <View style={[styles.dialog, { backgroundColor: theme.background, borderColor: theme.line }]}>
        <ThemedText type="heading">Nueva etiqueta</ThemedText>
        <TextInput
          value={value}
          onChangeText={(next) => {
            setValue(next);
            setError(null);
          }}
          autoFocus
          maxLength={MAX_TAG_LENGTH}
          placeholder="Nombre de la etiqueta"
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel="Nombre de la etiqueta"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={submit}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            styles.input,
            {
              color: theme.text,
              backgroundColor: theme.backgroundElement,
              borderColor: focused ? theme.accent : theme.line,
            },
            focused ? focusRing(theme.accent) : null,
          ]}
        />
        {error ? <ThemedText themeColor="danger">{error}</ThemedText> : null}
        <View style={styles.dialogActions}>
          <View style={styles.dialogAction}>
            <PrimaryButton label="Crear" onPress={submit} />
          </View>
          <View style={styles.dialogAction}>
            <PrimaryButton label="Volver" variant="secondary" onPress={onClose} />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );

  if (hosted) {
    return visible ? dialog : null;
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {dialog}
    </Modal>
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
  modalRoot: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.three,
  },
  hosted: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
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
});
