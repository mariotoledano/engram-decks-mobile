import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackLink } from '@/components/back-link';
import { ErrorView } from '@/components/error-view';
import { LoadingView } from '@/components/loading-view';
import { StudyCard } from '@/components/study-card';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { getFlashcard } from '@/services/flashcards';
import type { Flashcard } from '@/types/api';
import { requestErrorMessage } from '@/utils/request-feedback';

/** Misma altura que el contador «1/n» de una sesión de estudio. */
const STUDY_FOOTER_CONTENT = 20;

function routeParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export default function CardPreviewScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ cardId: string }>();
  const cardId = routeParam(params.cardId);
  const [card, setCard] = useState<Flashcard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const stay = useCallback(() => {}, []);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Tarjeta',
      headerBackVisible: false,
      headerLeft: () => <BackLink />,
    });
  }, [navigation]);

  const loadCard = useCallback(async () => {
    setLoading(true);
    try {
      setCard(await getFlashcard(cardId));
      setError(null);
    } catch (requestError) {
      setError(requestErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [cardId]);

  useEffect(() => {
    void loadCard();
  }, [loadCard]);

  return (
    <ThemedView style={styles.screen}>
      {loading && card === null ? (
        <LoadingView />
      ) : error && card === null ? (
        <ErrorView message={error} onRetry={() => void loadCard()} />
      ) : card ? (
        <>
          <View style={styles.stage}>
            <StudyCard
              key={card.id}
              card={card}
              canGoPrevious={false}
              canGoNext={false}
              onPrevious={stay}
              onNext={stay}
            />
          </View>
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
            <View style={styles.footerSpacer} />
          </View>
        </>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  stage: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.three,
  },
  footer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  footerSpacer: {
    height: STUDY_FOOTER_CONTENT,
  },
});
