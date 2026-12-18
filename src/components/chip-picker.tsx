import { Platform, Pressable, StyleSheet } from 'react-native';

import { PlusIcon } from '@/components/icons';
import { useTheme } from '@/hooks/use-theme';

interface AddChipButtonProps {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}

export function AddChipButton({ label, disabled = false, onPress }: AddChipButtonProps) {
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
      <PlusIcon color={theme.text} size={16} />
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
  webPointer: {
    cursor: 'pointer',
  },
});
