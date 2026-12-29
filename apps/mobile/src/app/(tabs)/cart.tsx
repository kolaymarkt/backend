// The Cart tab: what customers have picked, and what it costs.

import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useIsMutating, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, ErrorState, LoadingState } from '../../components/ScreenState';
import { TabHeader } from '../../components/TabHeader';
import { CartItemRow } from '../../features/cart/CartItemRow';
import { CART_CHANGES, cartQuery } from '../../features/cart/cartQueries';
import { MinimumOrder } from '../../features/cart/MinimumOrder';
import { catalogQuery } from '../../features/products/productQueries';
import { findProduct } from '../../features/products/products';
import { formatPrice } from '../../i18n/format';
import { useLocale } from '../../i18n/useLocale';
import { shared } from '../../sharedStyles';
import { spacing } from '../../theme';

/**
 * The header on top, the cart below.
 * Top-level page, no other file imports it. Expo Router opens it with the Cart tab.
 */
export default function CartScreen() {
  const { t } = useTranslation();
  return (
    <View style={shared.screen}>
      <TabHeader title={t('nav.cart')} />
      <CartContent />
    </View>
  );
}

/**
 * Shows what's missing to the minimum order, then the products, then the total.
 * Medusa keeps only the German product names in the cart, so we take the translated ones from the loaded shop.
 * Used in: CartScreen() above.
 */
function CartContent() {
  const { t } = useTranslation();
  const { bottom: bottomSpace } = useSafeAreaInsets(); // keeps the total above the tab bar
  const { data: cart, isPending, isLoadingError, refetch } = useQuery(cartQuery);
  const { data: departments = [] } = useQuery(catalogQuery(useLocale()));
  const isChanging = useIsMutating(CART_CHANGES) > 0;

  if (isPending) return <LoadingState message={t('cart.loading')} />;
  if (isLoadingError) return <ErrorState message={t('cart.error')} onRetry={refetch} />;
  if (cart.items.length === 0) return <EmptyState message={t('cart.empty')} />;

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace + spacing.xl }]}>
      <MinimumOrder total={cart.total} />
      {cart.items.map((item) => (
        <CartItemRow key={item.id} item={item} product={findProduct(departments, item.productId)} />
      ))}
      {/* Medusa adds everything up. Until its answer arrives, we show the old total a bit paler. */}
      <View style={[styles.totalRow, isChanging && shared.pale]}>
        <View>
          <Text style={shared.title}>{t('cart.total')}</Text>
          <Text style={shared.smallText}>{t('common.vat')}</Text>
        </View>
        <Text style={shared.title}>{formatPrice(cart.total)}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.lg },
});
