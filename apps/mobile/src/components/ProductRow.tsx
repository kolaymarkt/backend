// apps/mobile/src/components/ProductRow.tsx
//
// One product in a list. Used by the shop list today; search results, category
// listings and "buy again" all show the same row, which is why it is a component
// and not JSX inlined in a screen.
//
// It is PRESENTATIONAL: it takes a product and renders it. It does not fetch,
// does not navigate, does not know which screen it is on. The parent wraps it in
// whatever <Link> or handler that screen needs — so the row never has to grow a
// prop for "where does tapping go".
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { Money } from '@grocery/shared';
import type { CatalogProduct } from '../lib/catalog';
import { colors, radius, spacing, type } from '../theme';

/** Quick-and-dirty. Locale-aware Intl formatting lands in Step 24. */
function formatPrice(price: Money | null): string {
  if (!price) return '—';
  return `€${(price.amount / 100).toFixed(2)}`;
}

export function ProductRow({ product }: { product: CatalogProduct }) {
  return (
    <View style={styles.row}>
      {/* expo-image caches to memory AND disk, so a row scrolled back into view
          costs nothing. `recyclingKey` matters here: FlatList reuses row views,
          and without it a recycled row briefly shows the previous product's
          photo before the new one decodes. */}
      <Image
        source={product.thumbnail}
        style={styles.image}
        contentFit="cover"
        transition={150}
        recyclingKey={product.id}
      />
      <View style={styles.main}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        {product.unit ? <Text style={styles.unit}>{product.unit}</Text> : null}
      </View>
      <Text style={styles.price}>{formatPrice(product.price)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.xl,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  image: {
    width: 56,
    height: 56,
    borderRadius: radius.sm,
    backgroundColor: colors.fill, // shows while the photo loads
  },
  // flex:1 lets a long name wrap instead of shoving the price off-screen.
  main: { flex: 1, gap: spacing.xs / 2 },
  name: { ...type.bodyStrong, color: colors.text },
  unit: { ...type.caption, color: colors.textMuted },
  price: { ...type.price, color: colors.text },
});
