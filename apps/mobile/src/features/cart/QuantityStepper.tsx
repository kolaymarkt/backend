// The buttons "− 2 +" for changing how many pieces are in the cart.

import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { shared } from '../../sharedStyles';
import { useQuantity, useSetQuantity } from './cartQueries';

/**
 * Starts as a single "+". Once the product is in the cart, "−" and the number appear too.
 * Used in: ProductCard.tsx, CartItemRow.tsx and AddToCartButton.tsx.
 */
export function QuantityStepper({ variantId }: { variantId: string }) {
  const { t } = useTranslation();
  const quantity = useQuantity(variantId);
  const setQuantity = useSetQuantity();

  return (
    // `layout` makes the green box grow smoothly when "− 2" appears.
    <Animated.View layout={LinearTransition.duration(150)} style={[shared.button, styles.box]}>
      {quantity > 0 ? (
        <Animated.View entering={FadeIn.duration(150)} style={styles.minusAndNumber}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('cart.less')}
            onPress={() => setQuantity({ variantId, quantity: quantity - 1 })}
            style={styles.button}
          >
            <Text style={shared.plusMinus}>−</Text>
          </Pressable>
          <Text style={[shared.buttonText, styles.quantity]}>{quantity}</Text>
        </Animated.View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(quantity > 0 ? 'cart.more' : 'productPage.addToCart')}
        onPress={() => setQuantity({ variantId, quantity: quantity + 1 })}
        style={styles.button}
      >
        <Text style={shared.plusMinus}>+</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', overflow: 'hidden' },
  minusAndNumber: { flexDirection: 'row', alignItems: 'center' },
  // 44 points is the smallest size a finger hits reliably.
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  quantity: { minWidth: 20, textAlign: 'center' },
});
