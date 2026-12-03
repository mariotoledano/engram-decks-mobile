import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ListActionButtonProps {
  label: string;
  disabled: boolean;
  tone: 'neutral' | 'accent' | 'danger';
  onPress?: () => void;
}

function ListActionButton({ label, disabled, tone, onPress }: ListActionButtonProps) {
  const theme = useTheme();
  const inert = disabled || onPress == null;
  const filled = tone === 'accent' || tone === 'danger';
  const fill = tone === 'danger' ? theme.danger : theme.accent;
  const fillPressed = tone === 'danger' ? theme.danger : theme.accentPressed;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inert }}
      disabled={inert}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        filled
          ? {
              backgroundColor: pressed && !inert ? fillPressed : fill,
              borderColor: pressed && !inert ? fillPressed : fill,
              opacity: pressed && !inert && tone === 'danger' ? 0.85 : disabled ? 0.45 : 1,
            }
          : {
              backgroundColor: pressed && !inert ? theme.backgroundSelected : theme.backgroundElement,
              borderColor: theme.line,
              opacity: disabled ? 0.45 : 1,
            },
        Platform.OS === 'web' ? { cursor: inert ? 'default' : 'pointer' } : null,
      ]}>
      <ThemedText
        numberOfLines={2}
        style={[styles.actionLabel, filled ? { color: tone === 'danger' ? '#FFFBF5' : theme.onAccent } : null]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

interface ListActionBarProps {
  enabled: boolean;
  deleteLabel: string;
  onDelete: () => void;
  onAddTags: () => void;
  onRemoveTags: () => void;
}

export function ListActionBar({ enabled, deleteLabel, onDelete, onAddTags, onRemoveTags }: ListActionBarProps) {
  return (
    <View style={styles.actions}>
      <ListActionButton label="Añadir etiquetas" tone="neutral" disabled={!enabled} onPress={onAddTags} />
      <ListActionButton label="Quitar etiquetas" tone="neutral" disabled={!enabled} onPress={onRemoveTags} />
      <ListActionButton label={deleteLabel} tone="danger" disabled={!enabled} onPress={onDelete} />
    </View>
  );
}

export interface DialogAction {
  label: string;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
}

interface ActionDialogProps {
  visible: boolean;
  title: string;
  message: string;
  error?: string | null;
  dismissDisabled?: boolean;
  onDismiss: () => void;
  actions: DialogAction[];
  stackActions?: boolean;
}

export function ActionDialog({
  visible,
  title,
  message,
  error,
  dismissDisabled = false,
  onDismiss,
  actions,
  stackActions = false,
}: ActionDialogProps) {
  const theme = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => (dismissDisabled ? undefined : onDismiss())}>
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          disabled={dismissDisabled}
          onPress={onDismiss}
          style={styles.backdrop}
        />
        <View style={[styles.dialog, { backgroundColor: theme.background, borderColor: theme.line }]}>
          <ThemedText type="heading">{title}</ThemedText>
          <ThemedText>{message}</ThemedText>
          {error ? <ThemedText themeColor="danger">{error}</ThemedText> : null}
          <View style={[styles.dialogActions, stackActions ? styles.dialogActionsStacked : null]}>
            {actions.map((action) => (
              <View key={action.label} style={stackActions ? undefined : styles.dialogAction}>
                <PrimaryButton
                  label={action.label}
                  variant={action.variant ?? 'primary'}
                  disabled={action.disabled}
                  loading={action.loading}
                  onPress={action.onPress}
                />
              </View>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

interface ConfirmDeleteDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteDialog({
  visible,
  title,
  message,
  confirmLabel = 'Borrar',
  busy,
  error,
  onCancel,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <ActionDialog
      visible={visible}
      title={title}
      message={message}
      error={error}
      dismissDisabled={busy}
      onDismiss={onCancel}
      actions={[
        { label: 'Cancelar', variant: 'secondary', disabled: busy, onPress: onCancel },
        { label: confirmLabel, variant: 'danger', loading: busy, onPress: onConfirm },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.two,
  },
  actionButton: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
    paddingVertical: Spacing.two,
  },
  actionLabel: {
    textAlign: 'center',
    fontWeight: '600',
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
  dialogActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  dialogActionsStacked: {
    flexDirection: 'column',
  },
  dialogAction: {
    flex: 1,
  },
});
