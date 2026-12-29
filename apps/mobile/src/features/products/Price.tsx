// A price like on a supermarket shelf: big euros, small raised cents.

import { StyleSheet, Text, View } from 'react-native';
import type { Money } from '@grocery/shared';
import { formatPrice } from '../../i18n/format';
import { shared } from '../../sharedStyles';

/**
 * Shows "–" if there is no price. `large` is for the product page.
 * Used in: ProductCard.tsx, and SizeAndPrice.tsx for the large price on the product page.
 */
export function Price({ price, large }: { price: Money | null; large?: boolean }) {
  if (!price) return <Text style={shared.price}>–</Text>;

  const [euros, cents] = formatPrice(price).split(','); // "20,69 €" becomes "20" and "69 €"
  return (
    // Screen readers read out one price instead of two separate numbers.
    <View accessible accessibilityLabel={formatPrice(price)} style={styles.row}>
      <Text style={large ? shared.largePrice : shared.price}>{euros},</Text>
      <Text style={large ? shared.largePriceCents : shared.priceCents}>{cents}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
});
