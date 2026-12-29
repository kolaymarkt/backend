// Tells customers how much is still missing to the minimum order, or that their delivery is free.

import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { FadeInLeft } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import type { Money } from '@grocery/shared';
import { formatPrice } from '../../i18n/format';
import { shared } from '../../sharedStyles';
import { colors, spacing } from '../../theme';
import { MINIMUM_ORDER } from './cart';

/** The bar takes 0.3 seconds to grow or shrink, so it looks smooth and not like a jump. */
const SMOOTH = { transitionProperty: 'width', transitionDuration: 300 } as const;

/**
 * A text and a bar that fills up. Once the minimum order is reached, the yellow box takes their place.
 * Used in: cart.tsx, above the products.
 */
export function MinimumOrder({ total }: { total: Money }) {
  const { t } = useTranslation();
  const missingCents = MINIMUM_ORDER.amount - total.amount;
  if (missingCents <= 0) return <FreeDelivery />;

  const percentReached = (total.amount / MINIMUM_ORDER.amount) * 100;

  return (
    <View style={styles.box}>
      <Text style={shared.body}>
        {t('cart.missing', {
          missing: formatPrice({ ...total, amount: missingCents }),
          minimum: formatPrice(MINIMUM_ORDER),
        })}
      </Text>
      <View style={[shared.minimumOrderTrack, styles.track]}>
        <Animated.View style={[shared.minimumOrderBar, styles.bar, SMOOTH, { width: `${percentReached}%` }]} />
      </View>
    </View>
  );
}

/**
 * The good news in big letters, with a van that drives in from the left.
 * Used in: MinimumOrder() above, once the minimum order is reached.
 */
function FreeDelivery() {
  const { t } = useTranslation();
  return (
    <View style={[shared.freeDeliveryBox, styles.freeBox]}>
      <Animated.View entering={FadeInLeft.duration(500)}>
        <Image source={require('../../../assets/delivery.svg')} tintColor={colors.onAccent} style={styles.van} />
      </Animated.View>
      <Text style={[shared.freeDeliveryText, styles.freeText]}>{t('cart.freeDelivery')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.sm, paddingTop: spacing.lg },
  track: { height: 6, overflow: 'hidden' },
  bar: { height: '100%' },
  freeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
    padding: spacing.lg,
  },
  van: { width: 52, height: 28 },
  freeText: { flex: 1 },
});
