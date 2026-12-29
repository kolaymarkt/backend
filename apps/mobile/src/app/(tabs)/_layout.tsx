// The bar at the bottom of the app with its three tabs: Shop, Cart and Account.

import { NativeTabs } from 'expo-router/native-tabs';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { cartQuery } from '../../features/cart/cartQueries';
import { colors } from '../../theme';

/**
 * Draws the tabs. The number on the cart counts all pieces: 7 apples and 2 teas make 9.
 *
 * The bar and its icons come from the phone itself, so they look familiar.
 * `sf` is the icon's name on iPhones, `md` on Android.
 * `accessibilityLabel` is the text for screen readers.
 * Without it, they would keep the old language after a change.
 * Top-level file, no other file imports it. Expo Router puts it around the three tabs.
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const { data: pieceCount = 0 } = useQuery({
    ...cartQuery,
    select: (cart) => cart.items.reduce((pieces, item) => pieces + item.quantity, 0),
  });
  return (
    <NativeTabs tintColor={colors.primary} badgeBackgroundColor={colors.primary} badgeTextColor={colors.onPrimary}>
      <NativeTabs.Trigger name="(shop)" accessibilityLabel={t('nav.shop')}>
        <NativeTabs.Trigger.Icon sf="storefront" md="storefront" />
        <NativeTabs.Trigger.Label>{t('nav.shop')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="cart" accessibilityLabel={t('nav.cart')}>
        <NativeTabs.Trigger.Icon sf="cart" md="shopping_cart" />
        <NativeTabs.Trigger.Label>{t('nav.cart')}</NativeTabs.Trigger.Label>
        {pieceCount > 0 ? <NativeTabs.Trigger.Badge>{String(pieceCount)}</NativeTabs.Trigger.Badge> : null}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="account" accessibilityLabel={t('nav.account')}>
        <NativeTabs.Trigger.Icon sf="person" md="person" />
        <NativeTabs.Trigger.Label>{t('nav.account')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
