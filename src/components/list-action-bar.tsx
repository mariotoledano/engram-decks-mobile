import type { ReactNode } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { MinusIcon, PlusIcon, TrashIcon, type IconProps } from '@/components/icons';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Hueco que la lista debe dejar libre para no quedar bajo el panel. */
export const LIST_ACTION_BAR_INSET = 80;

interface DockActionProps {
  caption: string;
  label: string;
  icon: (props: IconProps) => ReactNode;
  disabled: boolean;
  tone: 'neutral' | 'danger';
  onPress?: () => void;
}

function DockAction({ caption, label, icon: Icon, disabled, tone, onPress }: DockActionProps) {
  const theme = useTheme();
  const inert = disabled || onPress == null;
  const color = tone === 'danger' ? theme.danger : theme.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inert }}
      disabled={inert}
      onPress={onPress}
      style={[styles.action, { opacity: inert ? 0.38 : 1 }, Platform.OS === 'web' ? { cursor: inert ? 'default' : 'pointer' } : null]}>
      {({ pressed }) => (
        <>
          <View style={[styles.iconWell, pressed && !inert ? { backgroundColor: theme.backgroundSelected } : null]}>
            <Icon color={color} size={22} />
          </View>
          <ThemedText numberOfLines={1} style={[styles.actionCaption, { color }]}>
            {caption}
          </ThemedText>
        </>
      )}
    </Pressable>
  );
}

function subjectOf(label: string) {
  const word = label.slice(label.lastIndexOf(' ') + 1);
  return word.charAt(0).toUpperCase() + word.slice(1);
}

interface ListActionBarProps {
  enabled: boolean;
  deleteLabel: string;
  onDelete: () => void;
  onAddTags: () => void;
  onRemoveTags: () => void;
}

export function ListActionBar({ enabled, deleteLabel, onDelete, onAddTags, onRemoveTags }: ListActionBarProps) {
  const theme = useTheme();

  return (
    <View pointerEvents="box-none" style={styles.dockSlot}>
      <View style={[styles.dock, { backgroundColor: theme.backgroundElement, borderTopColor: theme.line }]}>
        <DockAction
          caption="Etiquetas"
          label="Añadir etiquetas"
          icon={PlusIcon}
          tone="neutral"
          disabled={!enabled}
          onPress={onAddTags}
        />
        <DockAction
          caption="Etiquetas"
          label="Quitar etiquetas"
          icon={MinusIcon}
          tone="neutral"
          disabled={!enabled}
          onPress={onRemoveTags}
        />
        <DockAction
          caption={subjectOf(deleteLabel)}
          label={deleteLabel}
          icon={TrashIcon}
          tone="danger"
          disabled={!enabled}
          onPress={onDelete}
        />
      </View>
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
  dockSlot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2,
  },
  dock: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: 1,
    paddingVertical: Spacing.two,
  },
  action: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: Spacing.one,
  },
  iconWell: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCaption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    textAlign: 'center',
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
