import { router, useFocusEffect, useNavigation, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { DeckCard } from '@/components/deck-card';
import { ErrorView } from '@/components/error-view';
import { IconButton } from '@/components/icon-button';
import { GearIcon, UserIcon } from '@/components/icons';
import { LoadingView } from '@/components/loading-view';
import { ActionDialog } from '@/components/list-action-bar';
import { PrimaryButton } from '@/components/primary-button';
import { SCROLL_TOP_OFFSET, ScrollToTopButton } from '@/components/scroll-to-top-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getDataMode } from '@/services/data-mode';
import { loadDeckUsage } from '@/services/deck-usage';
import { listDecks } from '@/services/decks';
import { clearFreeStudyDeck, loadFreeStudyDeck } from '@/services/free-study-cache';
import type { Deck } from '@/types/api';
import { compareDecksByRecentStudy, studyDeckHref } from '@/utils/decks';
import { requestErrorMessage } from '@/utils/request-feedback';

const RECENT_DECK_LIMIT = 10;

export default function HomeScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const decksRef = useRef<Deck[] | null>(null);
  const listRef = useRef<FlatList<Deck>>(null);
  const seenMode = useRef(getDataMode());
  const requestId = useRef(0);
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumePrompt, setResumePrompt] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const recentDecks = useMemo(() => (decks ?? []).slice(0, RECENT_DECK_LIMIT), [decks]);

  const loadDecks = useCallback(async (mode: 'initial' | 'refresh') => {
    const request = ++requestId.current;
    const source = getDataMode();
    if (mode === 'initial') {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const [data, usage] = await Promise.all([listDecks(), loadDeckUsage()]);
      if (request !== requestId.current || getDataMode() !== source) {
        return;
      }
      const sorted = data
        .map((deck) => ({ ...deck, lastTimeStudiedAt: usage.get(deck.id) }))
        .sort(compareDecksByRecentStudy);
      decksRef.current = sorted;
      setDecks(sorted);
      setError(null);
    } catch (requestError) {
      if (request !== requestId.current || getDataMode() !== source) {
        return;
      }
      setError(requestErrorMessage(requestError));
    } finally {
      if (request === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerActions}>
          <IconButton
            icon={UserIcon}
            accessibilityLabel="Usuario"
            onPress={() => router.push('/user')}
          />
          <IconButton
            icon={GearIcon}
            accessibilityLabel="Configuración"
            onPress={() => router.push('/settings')}
          />
        </View>
      ),
    });
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      const current = getDataMode();
      if (seenMode.current !== current) {
        seenMode.current = current;
        decksRef.current = null;
        setDecks(null);
        setError(null);
      }
      void loadDecks(decksRef.current === null ? 'initial' : 'refresh');
    }, [loadDecks]),
  );

  const openFreeStudy = useCallback(() => {
    void (async () => {
      const cached = await loadFreeStudyDeck();
      if (cached === null) {
        router.push('/free-study');
        return;
      }
      setResumeError(null);
      setResumePrompt(true);
    })();
  }, []);

  const resumeCachedStudy = useCallback(() => {
    setResumePrompt(false);
    router.push('/study/free');
  }, []);

  const onListScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const visible = event.nativeEvent.contentOffset.y > SCROLL_TOP_OFFSET;
    setShowScrollTop((current) => (current === visible ? current : visible));
  }, []);

  const scrollToTop = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  const startFreshFreeStudy = useCallback(() => {
    void clearFreeStudyDeck()
      .then(() => {
        setResumePrompt(false);
        router.push('/free-study');
      })
      .catch(() => {
        setResumeError('No se pudo borrar la sesión guardada.');
      });
  }, []);

  return (
    <ThemedView style={styles.screen}>
      {loading && decks === null ? (
        <LoadingView />
      ) : error && decks === null ? (
        <ErrorView message={error} onRetry={() => void loadDecks('initial')} />
      ) : (
        <>
          <FlatList
            ref={listRef}
            data={recentDecks}
            keyExtractor={(item) => item.id}
            directionalLockEnabled
            removeClippedSubviews={false}
            contentContainerStyle={styles.list}
            scrollEventThrottle={16}
            onScroll={onListScroll}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadDecks('refresh')}
                tintColor={theme.text}
                colors={[theme.text]}
              />
            }
            ListHeaderComponent={
              <ThemedView style={styles.header}>
                <PrimaryButton label="Mazos" onPress={() => router.push('/decks')} />
                <PrimaryButton label="Tarjetas" onPress={() => router.push('/cards' as Href)} />
                <PrimaryButton label="Estudio libre" onPress={openFreeStudy} />
                <ThemedText type="heading">Recientes</ThemedText>
                {error ? (
                  <ThemedView type="backgroundElement" style={styles.banner}>
                    <ThemedText>{error}</ThemedText>
                    <Pressable accessibilityRole="button" onPress={() => void loadDecks('refresh')}>
                      <ThemedText type="linkPrimary">Reintentar</ThemedText>
                    </Pressable>
                  </ThemedView>
                ) : null}
              </ThemedView>
            }
            ListEmptyComponent={
              <ThemedView style={styles.empty}>
                <ThemedText themeColor="textSecondary">No hay mazos creados</ThemedText>
                <PrimaryButton label="Crear mazo" onPress={() => router.push('/decks/new')} />
              </ThemedView>
            }
            renderItem={({ item }) => <DeckCard deck={item} href={studyDeckHref(item)} />}
          />
          {showScrollTop ? <ScrollToTopButton onPress={scrollToTop} /> : null}
        </>
      )}
      <ActionDialog
        visible={resumePrompt}
        title="Estudio libre"
        message="Hay un estudio libre preparado."
        error={resumeError}
        stackActions
        onDismiss={() => {
          setResumePrompt(false);
          setResumeError(null);
        }}
        actions={[
          { label: 'Nuevo estudio libre', onPress: startFreshFreeStudy },
          { label: 'Recuperar estudio anterior', variant: 'secondary', onPress: resumeCachedStudy },
        ]}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  list: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    gap: Spacing.three,
    flexGrow: 1,
  },
  header: {
    gap: Spacing.three,
    marginBottom: Spacing.two,
  },
  empty: {
    gap: Spacing.two,
    marginTop: -Spacing.three,
  },
  banner: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
});
