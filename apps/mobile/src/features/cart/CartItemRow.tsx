// One product in the cart: photo, name, how many, and what they cost together.

import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { formatPrice, formatSize } from '../../i18n/format';
import { shared } from '../../sharedStyles';
import { spacing } from '../../theme';
import type { CatalogProduct } from '../products/productInterfaces';
import type { CartItem } from './cartInterfaces';
import { useQuantity } from './cartQueries';
import { QuantityStepper } from './QuantityStepper';

interface Props {
  item: CartItem;
  /**
   * The product from the loaded shop, for its photo, size and translated name.
   * Undefined if we no longer sell it. Then we show the German name from the cart.
   */
  product?: CatalogProduct;
}

/**
 * When the product leaves the cart, its row fades out and the others move up.
 * Used in: cart.tsx, once for every product in the cart.
 */
export function CartItemRow({ item, product }: Props) {
  const { t } = useTranslation();
  // After a tap on the last "−", the row goes at once, without waiting for Medusa.
  if (useQuantity(item.variantId) === 0) return null;

  return (
    <Animated.View layout={LinearTransition} exiting={FadeOut.duration(150)} style={[shared.lineBelow, styles.row]}>
      <Image source={product?.thumbnail} style={[shared.photo, styles.photo]} />
      <View style={styles.details}>
        <Text style={shared.body} numberOfLines={2}>
          {product?.name ?? item.name}
        </Text>
        {product?.content ? <Text style={shared.smallText}>{formatSize(product.content, t)}</Text> : null}
        <View style={styles.quantityAndTotal}>
          <QuantityStepper variantId={item.variantId} />
          <Text style={shared.bodyStrong}>{formatPrice(item.total)}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.lg },
  photo: { width: 72, height: 72 },
  details: { flex: 1, gap: spacing.xs },
  quantityAndTotal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs },
});
