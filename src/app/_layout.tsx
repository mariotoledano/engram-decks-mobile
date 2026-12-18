import 'react-native-gesture-handler';

import { NavigationBar } from 'expo-navigation-bar';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackLink } from '@/components/back-link';
import { HomeBackLink } from '@/components/home-back-link';
import { ScreenHeader } from '@/components/screen-header';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { hydrateDataMode } from '@/services/data-mode';
import { discardPersistedFreeStudyDecks } from '@/services/free-study-cache';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.background);
  }, [theme.background]);

  useEffect(() => {
    let active = true;
    void Promise.all([hydrateDataMode(), discardPersistedFreeStudyDecks()]).finally(() => {
      if (!active) {
        return;
      }
      setReady(true);
      void SplashScreen.hideAsync();
    });
    return () => {
      active = false;
    };
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: theme.background }]}>
      <NavigationBar style="auto" />
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <View style={[styles.root, { backgroundColor: theme.background }]}>
          <Stack
            screenOptions={{
              header: ScreenHeader,
              headerStyle: { backgroundColor: theme.background },
              headerTintColor: theme.text,
              headerTitleStyle: { color: theme.text },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: theme.background },
            }}>
            <Stack.Screen name="index" options={{ title: 'Engram Decks' }} />
            <Stack.Screen
              name="settings"
              options={{
                title: 'Configuración',
                headerBackVisible: false,
                headerLeft: () => <BackLink />,
              }}
            />
            <Stack.Screen
              name="decks/index"
              options={{
                title: 'Mazos',
                headerBackVisible: false,
                headerLeft: () => <HomeBackLink />,
              }}
            />
            <Stack.Screen
              name="decks/new"
              options={{
                title: 'Nuevo mazo',
                headerBackVisible: false,
                headerLeft: () => <BackLink />,
              }}
            />
            <Stack.Screen
              name="decks/[deckId]/index"
              options={{
                title: '',
                headerBackVisible: false,
                headerLeft: () => <BackLink />,
              }}
            />
            <Stack.Screen
              name="decks/[deckId]/edit"
              options={{
                title: 'Edición de mazo',
                headerBackVisible: false,
                headerLeft: () => <BackLink />,
              }}
            />
            <Stack.Screen
              name="cards/index"
              options={{
                title: 'Tarjetas',
                headerBackVisible: false,
                headerLeft: () => <HomeBackLink />,
              }}
            />
            <Stack.Screen
              name="cards/filters"
              options={{
                title: 'Filtros',
                headerBackVisible: false,
                headerLeft: () => <BackLink />,
              }}
            />
            <Stack.Screen
              name="catalog-picker"
              options={{
                title: '',
                headerBackVisible: false,
                headerLeft: () => <BackLink />,
              }}
            />
            <Stack.Screen
              name="cards/new"
              options={{
                title: 'Nueva tarjeta',
                headerBackVisible: false,
                headerLeft: () => <BackLink />,
              }}
            />
            <Stack.Screen
              name="cards/[cardId]/index"
              options={{
                title: 'Tarjeta',
                headerBackVisible: false,
                headerLeft: () => <BackLink />,
              }}
            />
            <Stack.Screen
              name="cards/[cardId]/edit"
              options={{
                title: 'Edición de tarjeta',
                headerBackVisible: false,
                headerLeft: () => <BackLink />,
              }}
            />
            <Stack.Screen
              name="free-study"
              options={{
                title: 'Estudio libre',
                headerBackVisible: false,
                headerLeft: () => <HomeBackLink />,
              }}
            />
            <Stack.Screen name="study/free" options={{ title: '' }} />
            <Stack.Screen name="study/[deckId]" options={{ title: '' }} />
          </Stack>
          <View
            collapsable={false}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.systemInset, { height: insets.bottom, backgroundColor: theme.background }]}
          />
        </View>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  systemInset: {
    width: '100%',
  },
});
