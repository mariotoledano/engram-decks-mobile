import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  accessibilityLabel: string;
  clearLabel: string;
}

export function SearchField({ value, onChange, placeholder, accessibilityLabel, clearLabel }: SearchFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <ThemedView
      ref={(node) => {
        if (Platform.OS === 'web' && node) {
          (node as unknown as HTMLElement).style.setProperty('--engram-accent', theme.accent);
        }
      }}
      type="backgroundElement"
      dataSet={{ searchField: 'true' }}
      style={[
        styles.searchRow,
        { borderColor: focused ? theme.accent : theme.line },
        focused ? focusRing(theme.accent) : null,
      ]}>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        accessibilityLabel={accessibilityLabel}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, { color: theme.text }]}
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
          onPress={() => onChange('')}
          hitSlop={Spacing.two}
          style={styles.clear}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            ×
          </ThemedText>
        </Pressable>
      ) : null}
    </ThemedView>
  );
}

/** Halo suave que sigue el radio del campo. El contorno nativo del navegador es un rectángulo. */
function focusRing(accent: string): ViewStyle {
  return (
    Platform.select<ViewStyle>({
      web: { boxShadow: `0 0 0 3px ${accent}33` },
      default: {},
    }) ?? {}
  );
}

const styles = StyleSheet.create({
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingLeft: Spacing.three,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    lineHeight: 24,
    paddingVertical: Spacing.two,
    ...Platform.select({
      web: {
        outlineWidth: 0,
      },
      default: {},
    }),
  },
  clear: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
