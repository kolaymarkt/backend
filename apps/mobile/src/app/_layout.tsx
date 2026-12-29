// Where the app starts: it sets the language, loads the products and then hides the logo.

import i18n from '../i18n'; // must stay first, so the language is set before any text is needed
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import type { Locale } from '@grocery/shared';
import { catalogQuery } from '../features/products/productQueries';
import { appMemory } from '../medusa/appMemory';
import { headerOptions } from '../theme';

// Keeps the logo on the screen until we hide it ourselves.
// This can't wait for the component below: by then, the phone would already have removed the logo.
SplashScreen.preventAutoHideAsync();

// Lets the logo fade out gently instead of just vanishing.
SplashScreen.setOptions({ duration: 300, fade: true });

/**
 * The logo stays for two seconds at most (this is in milliseconds). Usually the products are faster.
 * Without a limit, customers with no connection would look at the logo forever.
 */
const LONGEST_LOGO_TIME = 2000;

/**
 * Waits a moment: `await wait(2000)` continues after two seconds.
 * Used in: RootLayout() below.
 */
const wait = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

/**
 * The frame around every screen. It's drawn once and stays as long as the app is open.
 * Expo Router finds it by its name: a `_layout.tsx` always wraps the screens in its folder.
 * Top-level file, no other file imports it. Expo Router puts it around the whole app.
 */
export default function RootLayout() {
  useEffect(() => {
    // Load the products while the logo is still showing. The start screen then has them right away.
    const productsLoaded = appMemory.prefetchQuery(catalogQuery(i18n.language as Locale));

    // Hide the logo as soon as the products are here or the time is up, whichever comes first.
    // `finally` also runs after an error, so nobody gets stuck on the logo.
    Promise.race([productsLoaded, wait(LONGEST_LOGO_TIME)])
      .catch(() => {})
      .finally(() => {
        void SplashScreen.hideAsync();
      });
  }, []);

  return (
    // Shares the loaded data with all screens. It sits out here, so the data survives when a screen closes.
    <QueryClientProvider client={appMemory}>
      <SafeAreaProvider>
        <Stack screenOptions={headerOptions}>
          {/* The tabs have their own headers.
              The title is for screen readers, which read it out on the back button. */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: i18n.t('nav.shop') }} />
          {/* The product page covers the tab bar, because it has its own bar there with the cart button. */}
          <Stack.Screen name="product/[id]" />
        </Stack>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
