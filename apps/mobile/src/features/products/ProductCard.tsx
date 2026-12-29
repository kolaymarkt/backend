// A product in a list: photo, name, price and a + button. It looks the same everywhere in the shop.

import { StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { ShrinkOnPress } from '../../components/ShrinkOnPress';
import { formatPricePerUnit, formatSize } from '../../i18n/format';
import { shared } from '../../sharedStyles';
import { spacing, textStyles } from '../../theme';
import { QuantityStepper } from '../cart/QuantityStepper';
import { Price } from './Price';
import type { CatalogProduct } from './productInterfaces';

/**
 * How high a card of this width is. The long list of a department has to know it before it draws the cards.
 * It counts the photo, two lines for the name, the price, and two lines for size and price per unit.
 * `fontScale` is the text size the customer has set on their phone: 1 is normal, 2 is twice as big.
 *
 * If you add a line to the card, add it here too. Otherwise the rows overlap.
 * Used in: DepartmentProducts.tsx.
 */
export const getCardHeight = (width: number, fontScale: number) =>
  width +
  spacing.sm +
  spacing.xs +
  (4 * textStyles.caption.lineHeight + textStyles.price.lineHeight) * Math.max(fontScale, 1);

/**
 * A tap opens the product page, and + puts the cheapest size into the cart. Without a price there's no +.
 * The card is as wide as the place you put it in.
 * Used in: ProductShelf.tsx on the start screen, and DepartmentProducts.tsx on a department's page.
 */
export function ProductCard({ product }: { product: CatalogProduct }) {
  const { t } = useTranslation();
  const { price, content, variantId } = product;

  return (
    <View>
      <Link href={{ pathname: '/product/[id]', params: { id: product.id } }} asChild>
        <ShrinkOnPress>
          {/* Lists reuse their cards while scrolling.
              `recyclingKey` keeps the previous product's photo from flashing up. */}
          <Image source={product.thumbnail} recyclingKey={product.id} style={[shared.photo, styles.photo]} transition={150} />
          <Text style={[shared.productName, styles.name]} numberOfLines={2}>
            {product.name}
          </Text>
          <Price price={price} />
          {content ? (
            <View>
              <Text style={shared.smallText} numberOfLines={1}>
                {formatSize(content, t)}
              </Text>
              {price ? (
                <Text style={shared.smallText} numberOfLines={1}>
                  {formatPricePerUnit(price, content, t)}
                </Text>
              ) : null}
            </View>
          ) : null}
        </ShrinkOnPress>
      </Link>
      {/* The + sits on the photo but outside the link, because
          screen readers can't reach a button inside a link.
          With `box-none`, taps next to the + still open the product. */}
      {price && variantId ? (
        <View pointerEvents="box-none" style={styles.stepper}>
          <QuantityStepper variantId={variantId} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', aspectRatio: 1 },
  // As large as the photo, with the + in the lower right corner.
  stepper: {
    position: 'absolute',
    width: '100%',
    aspectRatio: 1,
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    padding: spacing.xs,
  },
  // Always two lines high, so the prices next to each other line up.
  name: { minHeight: 2 * textStyles.caption.lineHeight, marginTop: spacing.sm, marginBottom: spacing.xs },
});
