// The price on the product page, and the sizes to pick from. Each size has its own price.

import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { formatPricePerUnit, formatSize } from '../../i18n/format';
import { shared } from '../../sharedStyles';
import { spacing } from '../../theme';
import { Price } from './Price';
import type { CatalogProductDetail } from './productInterfaces';
import { SizeButton } from './SizeButton';

interface Props {
  product: CatalogProductDetail;
  /** The size that's selected right now. */
  variantId?: string;
  onChoose: (variantId: string) => void;
}

/**
 * Shows the price of the selected size, and a box for each size if there are several.
 * The page itself remembers the choice, because the cart button needs it too.
 * That's why a tap calls `onChoose`.
 * Used in: product/[id].tsx, below the name.
 */
export function SizeAndPrice({ product, variantId, onChoose }: Props) {
  const { t } = useTranslation();
  // If the sizes haven't loaded yet, we take the price from the product. It's the one of its cheapest size.
  const { price, content } = product.variants.find((variant) => variant.id === variantId) ?? product;

  return (
    <View style={styles.price}>
      <Price price={price} large />
      {content ? (
        <Text style={shared.smallText}>
          {formatSize(content, t)}
          {price ? ` · ${formatPricePerUnit(price, content, t)}` : ''}
        </Text>
      ) : null}
      <Text style={shared.smallText}>{t('common.vat')}</Text>

      {product.variants.length > 1 ? (
        <View accessibilityLabel={t('productPage.size')} style={styles.sizes}>
          {product.variants.map((variant) => (
            <SizeButton
              key={variant.id}
              size={variant}
              selected={variant.id === variantId}
              onPress={() => onChoose(variant.id)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  price: { gap: spacing.xs, paddingTop: spacing.md, paddingBottom: spacing.lg },
  sizes: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingTop: spacing.sm },
});
