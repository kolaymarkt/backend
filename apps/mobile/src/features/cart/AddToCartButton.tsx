// The button at the bottom of the product page. After the first tap it turns into "− 1 +".

import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { useQuantity, useSetQuantity } from './cartQueries';
import { QuantityStepper } from './QuantityStepper';

/**
 * Shows "Add to cart" while the product isn't in the cart yet, and "− 1 +" once it is.
 * Used in: product/[id].tsx, at the bottom of the page.
 */
export function AddToCartButton({ variantId }: { variantId: string }) {
  const { t } = useTranslation();
  const setQuantity = useSetQuantity();
  if (useQuantity(variantId) > 0) {
    return (
      <View style={styles.inCart}>
        <QuantityStepper variantId={variantId} />
      </View>
    );
  }
  return <Button label={t('productPage.addToCart')} onPress={() => setQuantity({ variantId, quantity: 1 })} />;
}

const styles = StyleSheet.create({
  // As high as the button, so nothing jumps when they swap.
  inCart: { height: 48, alignItems: 'center', justifyContent: 'center' },
});
