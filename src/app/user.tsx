import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignMiddleIcon,
  AlignRightIcon,
  AlignTopIcon,
  FontSizeLetterIcon,
  MoonIcon,
  SunIcon,
  SystemThemeIcon,
  type IconProps,
} from '@/components/icons';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppearancePreference } from '@/hooks/use-appearance';
import { useCardDisplayPreference } from '@/hooks/use-card-display';
import { useTheme } from '@/hooks/use-theme';
import { setAppearancePreference, type AppearancePreference } from '@/services/appearance';
import {
  CARD_FONT_METRICS,
  setCardDisplayPreference,
  type CardFontSize,
  type CardTextAlign,
  type CardVerticalAlign,
} from '@/services/card-display';

const APPEARANCE_OPTIONS: {
  id: AppearancePreference;
  label: string;
  icon?: (props: IconProps) => React.ReactNode;
}[] = [
  { id: 'light', label: 'Claro', icon: SunIcon },
  { id: 'dark', label: 'Oscuro', icon: MoonIcon },
  { id: 'system', label: 'Sistema', icon: SystemThemeIcon },
];

const FONT_SIZE_OPTIONS: {
  id: CardFontSize;
  label: string;
  icon: (props: IconProps) => React.ReactNode;
}[] = [
  {
    id: 'small',
    label: 'Pequeña',
    icon: (props) => <FontSizeLetterIcon {...props} fontSize={10} />,
    iconSize: 26,
  },
  {
    id: 'medium',
    label: 'Mediana',
    icon: (props) => <FontSizeLetterIcon {...props} fontSize={14} />,
    iconSize: 26,
  },
  {
    id: 'large',
    label: 'Grande',
    icon: (props) => <FontSizeLetterIcon {...props} fontSize={19} />,
    iconSize: 26,
  },
  {
    id: 'xlarge',
    label: 'Extra',
    icon: (props) => <FontSizeLetterIcon {...props} fontSize={24} />,
    iconSize: 26,
  },
];

const ALIGN_OPTIONS: {
  id: CardTextAlign;
  label: string;
  icon: (props: IconProps) => React.ReactNode;
}[] = [
  { id: 'left', label: 'Izquierda', icon: AlignLeftIcon },
  { id: 'center', label: 'Centro', icon: AlignCenterIcon },
  { id: 'right', label: 'Derecha', icon: AlignRightIcon },
];

const VERTICAL_OPTIONS: {
  id: CardVerticalAlign;
  label: string;
  icon: (props: IconProps) => React.ReactNode;
  iconSize: number;
}[] = [
  { id: 'top', label: 'Arriba', icon: AlignTopIcon, iconSize: 24 },
  { id: 'center', label: 'Centro', icon: AlignMiddleIcon, iconSize: 24 },
];

export default function UserScreen() {
  const theme = useTheme();
  const appearance = useAppearancePreference();
  const display = useCardDisplayPreference();
  const metrics = CARD_FONT_METRICS[display.fontSize];
  const [error, setError] = useState<string | null>(null);

  const chooseAppearance = (next: AppearancePreference) => {
    if (next === appearance) {
      return;
    }
    setError(null);
    void setAppearancePreference(next).catch(() => {
      setError('No se pudo guardar el modo de apariencia.');
    });
  };

  const chooseFontSize = (next: CardFontSize) => {
    if (next === display.fontSize) {
      return;
    }
    setError(null);
    void setCardDisplayPreference({ fontSize: next }).catch(() => {
      setError('No se pudo guardar el tamaño de fuente.');
    });
  };

  const chooseAlign = (next: CardTextAlign) => {
    if (next === display.align) {
      return;
    }
    setError(null);
    void setCardDisplayPreference({ align: next }).catch(() => {
      setError('No se pudo guardar el alineamiento.');
    });
  };

  const chooseVertical = (next: CardVerticalAlign) => {
    if (next === display.vertical) {
      return;
    }
    setError(null);
    void setCardDisplayPreference({ vertical: next }).catch(() => {
      setError('No se pudo guardar la posición.');
    });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <ThemedText type="subtitle">Apariencia</ThemedText>

        <View style={styles.subsection}>
          <ThemedText type="heading">Tema</ThemedText>
          <SegmentedControl
            options={APPEARANCE_OPTIONS}
            selected={appearance}
            onSelect={chooseAppearance}
            tall
          />
        </View>

        <View style={styles.subsection}>
          <ThemedText type="heading">Tamaño de fuente</ThemedText>
          <SegmentedControl
            options={FONT_SIZE_OPTIONS}
            selected={display.fontSize}
            onSelect={chooseFontSize}
            tall
          />
        </View>

        <View style={styles.subsection}>
          <ThemedText type="heading">Alineamiento</ThemedText>
          <SegmentedControl options={ALIGN_OPTIONS} selected={display.align} onSelect={chooseAlign} tall />
        </View>

        <View style={styles.subsection}>
          <ThemedText type="heading">Posición</ThemedText>
          <SegmentedControl
            options={VERTICAL_OPTIONS}
            selected={display.vertical}
            onSelect={chooseVertical}
            tall
          />
        </View>

        <View style={styles.subsection}>
          <ThemedText type="heading">Vista previa</ThemedText>
          <ThemedView type="backgroundElement" style={[styles.preview, { borderColor: theme.line }]}>
            <View style={[styles.previewStripe, { backgroundColor: theme.accent }]} />
            <View
              style={[
                styles.previewBody,
                { justifyContent: display.vertical === 'top' ? 'flex-start' : 'center' },
              ]}>
              <ThemedText
                style={{
                  fontSize: metrics.fontSize,
                  lineHeight: metrics.lineHeight,
                  textAlign: display.align,
                }}>
                El hipocampo consolida recuerdos a largo plazo.
              </ThemedText>
            </View>
            <View style={styles.previewStripe} />
          </ThemedView>
        </View>
      </View>

      {error ? <ThemedText themeColor="danger">{error}</ThemedText> : null}
    </ScrollView>
  );
}

function SegmentedControl<T extends string>({
  options,
  selected,
  onSelect,
  tall = false,
}: {
  options: {
    id: T;
    label: string;
    icon?: (props: IconProps) => ReactNode;
    iconSize?: number;
  }[];
  selected: T;
  onSelect: (id: T) => void;
  tall?: boolean;
}) {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.segment, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
      {options.map((option) => {
        const isSelected = selected === option.id;
        const color = isSelected ? theme.onAccent : theme.text;
        const Icon = option.icon;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(option.id)}
            style={({ pressed }) => [
              styles.segmentItem,
              tall ? styles.segmentItemTall : null,
              {
                backgroundColor: isSelected
                  ? pressed
                    ? theme.accentPressed
                    : theme.accent
                  : pressed
                    ? theme.backgroundSelected
                    : 'transparent',
              },
              Platform.OS === 'web' ? styles.webPressable : null,
            ]}>
            {Icon ? <Icon color={color} size={option.iconSize ?? 22} /> : null}
            <ThemedText type="smallBold" style={{ color, textAlign: 'center' }}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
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
    gap: Spacing.three,
  },
  subsection: {
    gap: Spacing.two,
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
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.one,
    paddingVertical: Spacing.two,
  },
  segmentItemTall: {
    minHeight: 68,
  },
  preview: {
    minHeight: 140,
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 1,
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  previewStripe: {
    width: 4,
  },
  previewBody: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
  },
  webPressable: {
    cursor: 'pointer',
  },
});
