// A simple table: the name on the left, the value on the right, like "Salt" and "0,01 g".

import { StyleSheet, Text, View } from 'react-native';
import { shared } from '../sharedStyles';
import { spacing } from '../theme';

/**
 * If a value is missing, its row is left out:
 *
 *   <InfoTable rows={[['Marke', 'Yayla'], ['Barcode', undefined]]} />     shows only the brand
 *
 * Used in: NutritionSection.tsx, and ProductInfo.tsx for brand, origin, manufacturer and barcode.
 */
export function InfoTable({ rows }: { rows: [label: string, value: string | undefined][] }) {
  return (
    <View>
      {rows.map(([label, value]) =>
        value ? (
          <View key={label} style={styles.row}>
            <Text style={shared.mutedText}>{label}</Text>
            <Text style={[shared.body, styles.value]}>{value}</Text>
          </View>
        ) : null
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg, paddingVertical: spacing.xs },
  value: { flexShrink: 1, textAlign: 'right' },
});
