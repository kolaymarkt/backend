// The Shop tab: customers go from the start screen into a department and back, while the tab bar stays visible.

import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { headerOptions } from '../../../theme';

/**
 * Keeps the start screen and the departments together.
 * A department opens on top, and the back button closes it.
 * The start screen draws its own header, so the standard one is off.
 * Its title is still needed: screen readers read it out on the back button.
 * Top-level file, no other file imports it. Expo Router puts it around the start screen and the departments.
 */
export default function ShopLayout() {
  const { t } = useTranslation();
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen name="index" options={{ headerShown: false, title: t('nav.shop') }} />
    </Stack>
  );
}
