import type { NativeStackHeaderProps } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackLink } from '@/components/back-link';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getDataMode, subscribeDataMode } from '@/services/data-mode';
import {
  getActiveLibraryId,
  getActiveLibraryName,
  subscribeActiveLibrary,
} from '@/services/local/library-sync';
import {
  getServerReachability,
  refreshServerReachability,
  subscribeServerReachability,
  type ServerReachability,
} from '@/services/server-reachability';

const BAR_HEIGHT = Platform.OS === 'ios' ? 44 : 64;
const SUBTITLE_EXTRA = 18;

function headerTitle(options: NativeStackHeaderProps['options']): string {
  if (typeof options.headerTitle === 'string') {
    return options.headerTitle;
  }
  return options.title ?? '';
}

export function ScreenHeader(props: NativeStackHeaderProps) {
  return <ScreenHeaderView {...props} />;
}

function ScreenHeaderView({ back, options }: NativeStackHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const canGoBack = back != null;
  const title = headerTitle(options);
  const subtitle = useHomeSourceSubtitle(title === 'Engram Decks');
  const tintColor = theme.text;
  const barHeight = subtitle != null ? BAR_HEIGHT + SUBTITLE_EXTRA : BAR_HEIGHT;
  const left =
    options.headerLeft?.({
      tintColor,
      canGoBack,
      label: back?.title,
    }) ?? (canGoBack && options.headerBackVisible !== false ? <BackLink /> : null);
  const right = options.headerRight?.({
    tintColor,
    canGoBack,
  });

  return (
    <View style={[styles.bar, { paddingTop: insets.top, height: insets.top + barHeight, backgroundColor: theme.background }]}>
      <View style={styles.column}>
        {left != null ? <View style={styles.back}>{left}</View> : null}
        {title.length > 0 ? (
          <View style={styles.titleBlock}>
            <ThemedText accessibilityRole="header" numberOfLines={1} style={[styles.title, options.headerTitleStyle]}>
              {title}
            </ThemedText>
            {subtitle != null ? <HomeSourceSubtitleView subtitle={subtitle} /> : null}
          </View>
        ) : (
          <View style={styles.titleBlock} />
        )}
        {right != null ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

type HomeSourceSubtitle =
  | { kind: 'library'; label: string }
  | { kind: 'server'; reachability: ServerReachability };

function useHomeSourceSubtitle(enabled: boolean): HomeSourceSubtitle | null {
  const mode = useSyncExternalStore(subscribeDataMode, getDataMode, getDataMode);
  const libraryName = useSyncExternalStore(
    subscribeActiveLibrary,
    activeLibraryLabel,
    activeLibraryLabel,
  );
  const reachability = useSyncExternalStore(
    subscribeServerReachability,
    getServerReachability,
    getServerReachability,
  );

  useEffect(() => {
    if (!enabled || mode !== 'remote') {
      return;
    }
    void refreshServerReachability();
  }, [enabled, mode]);

  if (!enabled) {
    return null;
  }
  if (mode === 'remote') {
    return { kind: 'server', reachability };
  }
  return {
    kind: 'library',
    label: libraryName != null ? `Biblioteca activa: ${libraryName}` : 'Biblioteca activa',
  };
}

function HomeSourceSubtitleView({ subtitle }: { subtitle: HomeSourceSubtitle }) {
  const theme = useTheme();
  if (subtitle.kind === 'library') {
    return (
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {subtitle.label}
      </ThemedText>
    );
  }

  const online = subtitle.reachability === 'online';
  const checking = subtitle.reachability === 'unknown';
  const disconnected = subtitle.reachability === 'offline';
  const dotColor = checking ? theme.textSecondary : online ? theme.moss : theme.danger;
  const statusLabel = checking
    ? 'Servidor, comprobando conexión'
    : online
      ? 'Servidor conectado'
      : 'Servidor desconectado';
  const statusText = disconnected ? 'Servidor (desconectado)' : 'Servidor';

  return (
    <View accessible accessibilityLabel={statusLabel} style={styles.serverStatus}>
      <View style={[styles.serverDot, { backgroundColor: dotColor }]} />
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {statusText}
      </ThemedText>
    </View>
  );
}

function activeLibraryLabel(): string | null {
  return getActiveLibraryName() ?? getActiveLibraryId();
}

const styles = StyleSheet.create({
  bar: {
    justifyContent: 'flex-end',
  },
  column: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  back: {
    marginRight: Spacing.two,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  serverStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  serverDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  title: {
    fontSize: Platform.OS === 'ios' ? 17 : Platform.OS === 'android' ? 20 : 18,
    lineHeight: Platform.OS === 'ios' ? 22 : Platform.OS === 'android' ? 26 : 24,
    fontWeight: Platform.OS === 'ios' ? '700' : '500',
  },
  right: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: Spacing.two,
  },
});
