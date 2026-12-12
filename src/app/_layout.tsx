import 'react-native-gesture-handler';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { BackLink } from '@/components/back-link';
import { HomeBackLink } from '@/components/home-back-link';
import { ScreenHeader } from '@/components/screen-header';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { hydrateDataMode } from '@/services/data-mode';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const theme = useTheme();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void hydrateDataMode().finally(() => {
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
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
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
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
