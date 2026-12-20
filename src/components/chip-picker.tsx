import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';

import { FilterIcon, PlusIcon, type IconProps } from '@/components/icons';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ChipActionButtonProps {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}

function ChipActionButton({
  label,
  disabled = false,
  onPress,
  Icon,
}: ChipActionButtonProps & { Icon: (props: IconProps) => ReactNode }) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.addChip,
        {
          borderColor: theme.line,
          backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
          opacity: disabled ? 0.6 : 1,
        },
        Platform.OS === 'web' ? styles.webPointer : null,
      ]}>
      <Icon color={theme.text} size={16} />
    </Pressable>
  );
}

export function AddChipButton({ label, disabled = false, onPress }: ChipActionButtonProps) {
  return <ChipActionButton label={label} disabled={disabled} onPress={onPress} Icon={PlusIcon} />;
}

export function FilterChipAction({ label, disabled = false, onPress }: ChipActionButtonProps) {
  return <ChipActionButton label={label} disabled={disabled} onPress={onPress} Icon={FilterIcon} />;
}

export function FilterPromptButton({ label, disabled = false, onPress }: ChipActionButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.promptChip,
        {
          borderColor: theme.line,
          backgroundColor: pressed ? theme.backgroundSelected : theme.background,
          opacity: disabled ? 0.6 : 1,
        },
        Platform.OS === 'web' ? styles.webPointer : null,
      ]}>
      <FilterIcon color={theme.textSecondary} size={16} />
      <ThemedText type="small">{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  addChip: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: Spacing.one,
    paddingLeft: Spacing.two,
    paddingRight: Spacing.three,
  },
  webPointer: {
    cursor: 'pointer',
  },
});
