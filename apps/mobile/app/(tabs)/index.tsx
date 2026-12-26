// apps/mobile/app/(tabs)/index.tsx — Shop tab (the landing for now).
//
// The catalog comes from the Medusa Store API via src/lib/catalog.ts, cached by
// TanStack Query. Product names and prices are DATA, not UI chrome, so they are
// never passed through t(); the screen's own labels always are.
import { Link } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { I18N_KEYS, type Locale } from '@grocery/shared';
import { fetchProducts } from '../../src/lib/catalog';
import { catalogKeys } from '../../src/lib/queryKeys';
import { ProductRow } from '../../src/components/ProductRow';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ScreenState';
import { colors, spacing, type } from '../../src/theme';

export default function ShopScreen() {

  const { t, i18n } = useTranslation();

  const locale = i18n.language as Locale;

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: catalogKeys.list(locale),
    queryFn: () => fetchProducts(locale),
  });

  if (isPending) return <LoadingState message={t(I18N_KEYS.shop.loading)} />;

  if (isError) {
    return (
      <ErrorState
        message={t(I18N_KEYS.shop.error)}
        retryLabel={t(I18N_KEYS.shop.retry)}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        // The header scrolls with the list — good place for the screen title.
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>{t(I18N_KEYS.shop.title)}</Text>
            <Text style={styles.subtitle}>
              {t(I18N_KEYS.shop.count, { count: data.length })}
            </Text>
          </View>
        }
        ListEmptyComponent={<EmptyState message={t(I18N_KEYS.shop.empty)} />}
        renderItem={({ item }) => (
          <Link href={`/product/${item.id}`} asChild>
            <Pressable>
              <ProductRow product={item} />
            </Pressable>
          </Link>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
  title: { ...type.title, color: colors.text },
  subtitle: { ...type.caption, color: colors.textMuted },
});
