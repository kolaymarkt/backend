// apps/mobile/app/(tabs)/_layout.tsx — the three-tab shell: Shop / Cart / Account.
// Tab titles come from t() with keys registered in @grocery/shared (no hard-coded
// user-facing strings — the day-one i18n rule from the Phase 1 plan, Step 8).
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { I18N_KEYS } from '@grocery/shared';

export default function TabsLayout() {
  const { t } = useTranslation();
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: t(I18N_KEYS.nav.shop) }} />
      <Tabs.Screen name="cart" options={{ title: t(I18N_KEYS.nav.cart) }} />
      <Tabs.Screen name="account" options={{ title: t(I18N_KEYS.nav.account) }} />
    </Tabs>
  );
}
