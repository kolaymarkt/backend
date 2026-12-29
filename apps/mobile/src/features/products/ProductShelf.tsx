// A row of products from one department on the start screen, for browsing and buying right there.

import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { shared } from '../../sharedStyles';
import { spacing } from '../../theme';
import { ProductCard } from './ProductCard';
import type { Category } from './productInterfaces';

/** How many products the row shows. The rest is behind "All". */
const PRODUCTS_PER_SHELF = 8;

/**
 * The department's name, a link to all of its products, and the first few to swipe through.
 * Used in: (shop)/index.tsx, once for every department.
 */
export function ProductShelf({ department }: { department: Category }) {
  const { t } = useTranslation();
  return (
    <View style={styles.shelf}>
      <View style={styles.header}>
        <Text style={shared.heading}>{department.name}</Text>
        <Link href={{ pathname: '/category/[handle]', params: { handle: department.handle } }} asChild>
          <Pressable hitSlop={spacing.md}>
            <Text style={shared.link}>{t('shop.all')}</Text>
          </Pressable>
        </Link>
      </View>
      <FlatList
        horizontal
        data={department.products.slice(0, PRODUCTS_PER_SHELF)}
        keyExtractor={(product) => product.id}
        renderItem={({ item: product }) => (
          <View style={styles.card}>
            <ProductCard product={product} />
          </View>
        )}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cards}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  shelf: { paddingTop: spacing.xl },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  cards: { gap: spacing.md, paddingHorizontal: spacing.lg },
  card: { width: 140 },
});
