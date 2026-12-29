// A box for one size of a product, like "500 g" with its price. Customers compare the sizes and tap the one they want.

import { Pressable, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { formatPrice, formatSize } from '../../i18n/format';
import { shared } from '../../sharedStyles';
import { spacing } from '../../theme';
import type { CatalogVariant } from './productInterfaces';

interface Props {
  size: CatalogVariant;
  /** The selected size has a green frame, the others a grey one. */
  selected: boolean;
  onPress: () => void;
}

/**
 * Shows one size. If Medusa doesn't tell us how much is in it, we show the article number instead.
 * A size without a price can't be bought, so it's pale and can't be tapped.
 * Used in: SizeAndPrice.tsx, once for every size.
 */
export function SizeButton({ size, selected, onPress }: Props) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !size.price }}
      disabled={!size.price}
      onPress={onPress}
      style={[shared.sizeBox, styles.box, selected && shared.selectedSizeBox, !size.price && shared.pale]}
    >
      <Text style={shared.bodyStrong}>{size.content ? formatSize(size.content, t) : size.sku}</Text>
      <Text style={shared.smallText}>{size.price ? formatPrice(size.price) : '–'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { minWidth: 88, alignItems: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
});
