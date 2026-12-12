import { router, useFocusEffect, useNavigation, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet } from 'react-native';

import { DeckCard } from '@/components/deck-card';
import { ErrorView } from '@/components/error-view';
import { IconButton } from '@/components/icon-button';
import { GearIcon } from '@/components/icons';
import { LoadingView } from '@/components/loading-view';
import { ActionDialog } from '@/components/list-action-bar';
import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getDataMode } from '@/services/data-mode';
import { listDecks } from '@/services/decks';
import { clearFreeStudyDeck, loadFreeStudyDeck } from '@/services/free-study-cache';
import type { Deck } from '@/types/api';
import { compareDecksByRecentStudy, studyDeckHref } from '@/utils/decks';
import { requestErrorMessage } from '@/utils/request-feedback';

export default function HomeScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const decksRef = useRef<Deck[] | null>(null);
  const seenMode = useRef(getDataMode());
  const requestId = useRef(0);
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumePrompt, setResumePrompt] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);

  const loadDecks = useCallback(async (mode: 'initial' | 'refresh') => {
    const request = ++requestId.current;
    const source = getDataMode();
    if (mode === 'initial') {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const data = await listDecks();
      if (request !== requestId.current || getDataMode() !== source) {
        return;
      }
      const sorted = [...data].sort(compareDecksByRecentStudy);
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
        <IconButton
          icon={GearIcon}
          accessibilityLabel="Configuración"
          onPress={() => router.push('/settings')}
        />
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
        <FlatList
          data={decks ?? []}
          keyExtractor={(item) => item.id}
          directionalLockEnabled
          removeClippedSubviews={false}
          contentContainerStyle={styles.list}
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
