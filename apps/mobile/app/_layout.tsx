// apps/mobile/app/_layout.tsx — root navigator (Expo Router)
//
// Importing the i18n module for its side effect configures i18next before the
// first screen renders (moved here from the old App.tsx). The default export is
// the instance, used below to read the resolved language.
import i18n from '../src/i18n';
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import type { Locale } from '@grocery/shared';
import { queryClient } from '../src/lib/queryClient';
import { catalogKeys } from '../src/lib/queryKeys';
import { fetchProducts } from '../src/lib/catalog';

// MODULE SCOPE, and deliberately not awaited — by the time a component body
// runs, the native splash has already been dismissed and there is nothing left
// to prevent. This is the one call that must happen before React renders.
SplashScreen.preventAutoHideAsync();

// Fade rather than a hard cut, so the handover to the loaded UI isn't a snap.
SplashScreen.setOptions({ duration: 300, fade: true });

/**
 * Longest the logo may stay up. NOT a delay — the splash hides as soon as the
 * catalog lands, which is usually well under this. It only matters when the
 * backend is unreachable: without a ceiling the app would sit on the logo
 * forever, showing no error and offering no way out.
 */
const SPLASH_MAX_MS = 2000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function RootLayout() {
  useEffect(() => {
    // Prefetch into the SHARED cache, not into this component. The Shop screen
    // then mounts with its data already present and renders the list directly,
    // instead of flashing a spinner the splash was meant to cover.
    const ready = queryClient.prefetchQuery({
      queryKey: catalogKeys.list(i18n.language as Locale),
      queryFn: () => fetchProducts(i18n.language as Locale),
    });

    // Race the fetch against the ceiling; whichever settles first wins.
    // `catch` before `finally` so a rejection can never surface as an unhandled
    // promise, and `finally` so the splash comes down on every path — success,
    // failure or timeout. A splash that can get stuck is worse than no splash.
    Promise.race([ready, wait(SPLASH_MAX_MS)])
      .catch(() => {})
      .finally(() => {
        void SplashScreen.hideAsync();
      });
  }, []);

  return (
    // The provider sits at the ROOT so the cache outlives any single screen —
    // that is what makes navigating back instant instead of a refetch.
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <StatusBar style="auto" />
        <Stack>
          {/* The tab bar owns its own headers, so hide the stack header over it. */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {/* Product detail is pushed on top of the tabs (stacked). */}
          <Stack.Screen name="product/[id]" />
        </Stack>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
