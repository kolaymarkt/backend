// One part of the product page, like "Allergens" or "Storage". It makes them all look the same.

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { shared } from '../sharedStyles';
import { spacing } from '../theme';

/**
 * A thin line, a heading, and below it whatever you put inside.
 * Used in: FoodSection.tsx, NutritionSection.tsx and ProductInfo.tsx.
 */
export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={[shared.lineAbove, styles.section]}>
      <Text accessibilityRole="header" style={shared.heading}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm, paddingVertical: spacing.lg },
});
