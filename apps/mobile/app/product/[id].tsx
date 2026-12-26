// apps/mobile/app/product/[id].tsx — Product detail (Step 10).
//
// Two kinds of state meet here, and the split is the point:
//   the PRODUCT comes from Medusa    -> useQuery (server state, cached, shared)
//   the SELECTED SIZE is a tap       -> useState (client state, local, throwaway)
// Nothing outside this screen cares which size is highlighted, and it must not
// survive a reload — so it never goes near the cache.
import { useState } from 'react';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { I18N_KEYS, type Locale, type Money } from '@grocery/shared';
import {
  fetchProduct,
  type CatalogProduct,
  type CatalogProductDetail,
  type CatalogVariant,
} from '../../src/lib/catalog';
import { catalogKeys } from '../../src/lib/queryKeys';
import { ErrorState, LoadingState } from '../../src/components/ScreenState';
import { colors, radius, spacing, type } from '../../src/theme';

/** Quick-and-dirty. Locale-aware Intl formatting lands in Step 24. */
function formatPrice(price: Money | null): string {
  if (!price) return '—';
  return `€${(price.amount / 100).toFixed(2)}`;
}

export default function ProductDetailScreen() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as Locale;
  const { id } = useLocalSearchParams<{ id: string }>();

  const queryClient = useQueryClient();

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: catalogKeys.detail(id, locale),
    queryFn: () => fetchProduct(id, locale),

    /**
     * You arrived here by tapping a row, so the list ALREADY holds this
     * product's name, price and thumbnail. Seeding those means the screen paints
     * immediately with real content and fills in description and sizes when the
     * detail request lands — instead of showing a spinner for data we have.
     *
     * Placeholder data is never written to the cache: it renders, then the real
     * result replaces it. Returning undefined (product not in the list cache —
     * a deep link, or a cold start) falls back to the normal loading state.
     */
    placeholderData: (): CatalogProductDetail | undefined => {
      const list = queryClient.getQueryData<CatalogProduct[]>(catalogKeys.list(locale));
      const known = list?.find((p) => p.id === id);
      if (!known) return undefined;
      return { ...known, variants: [], images: [], description: undefined };
    },
  });

  // Only the CHOSEN id is stored. The variant object itself is derived below —
  // storing the object would leave a stale copy behind after a refetch.
  const [chosenId, setChosenId] = useState<string | null>(null);

  if (isPending) return <LoadingState message={t(I18N_KEYS.product.loading)} />;

  if (isError) {
    return (
      <ErrorState
        message={t(I18N_KEYS.product.error)}
        retryLabel={t(I18N_KEYS.product.retry)}
        onRetry={() => refetch()}
      />
    );
  }

  // Derive, don't synchronise: falling back to the first variant means no
  // useEffect is needed to "initialise" the selection once data arrives.
  const selected: CatalogVariant | undefined =
    data.variants.find((v) => v.id === chosenId) ?? data.variants[0];

  const image = data.images[0] ?? data.thumbnail;

  return (
    <>
      {/* Header title is the product name, so it can only be set after loading. */}
      <Stack.Screen options={{ title: data.name }} />

      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        {image ? (
          <Image
            source={image}
            // The list already downloaded and cached the 14 KB thumbnail; the
            // detail photo is a DIFFERENT file (products/ vs thumbs/, 35 KB) and
            // has never been fetched. Showing the cached thumb underneath means
            // the photo is there the instant the screen opens, then sharpens —
            // instead of a blank box while S3 answers.
            placeholder={data.thumbnail}
            placeholderContentFit="cover"
            style={styles.image}
            contentFit="cover"
            transition={200}
          />
        ) : null}

        <View style={styles.body}>
          <Text style={styles.name}>{data.name}</Text>
          <Text style={styles.price}>{formatPrice(selected?.price ?? data.price)}</Text>

          {/* One size is not a choice — only offer the selector when it is. */}
          {data.variants.length > 1 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t(I18N_KEYS.product.size)}</Text>
              <View style={styles.sizes}>
                {data.variants.map((variant) => {
                  const active = variant.id === selected?.id;
                  return (
                    <Pressable
                      key={variant.id}
                      onPress={() => setChosenId(variant.id)}
                      style={[styles.size, active && styles.sizeActive]}
                    >
                      <Text style={[styles.sizeLabel, active && styles.sizeLabelActive]}>
                        {variant.unit ?? variant.sku}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : selected?.unit ? (
            <Text style={styles.unit}>{selected.unit}</Text>
          ) : null}

          {data.description ? (
            <Text style={styles.description}>{data.description}</Text>
          ) : null}
        </View>
      </ScrollView>

      {/* Pinned outside the ScrollView so it stays reachable on a long page. */}
      <View style={styles.footer}>
        <Pressable style={[styles.cta, styles.ctaDisabled]} disabled>
          <Text style={styles.ctaLabel}>{t(I18N_KEYS.product.addToCart)}</Text>
        </Pressable>
        <Text style={styles.ctaNote}>{t(I18N_KEYS.product.comingSoon)}</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: spacing.xxl },
  // Square: product photos are square, and a fixed height would letterbox them.
  image: { width: '100%', aspectRatio: 1, backgroundColor: colors.fill },
  body: { padding: spacing.xl, gap: spacing.md },
  name: { ...type.title, color: colors.text },
  price: { ...type.title, color: colors.primary },
  unit: { ...type.body, color: colors.textMuted },
  section: { gap: spacing.sm },
  sectionTitle: { ...type.heading, color: colors.text },
  sizes: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  size: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  sizeActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  sizeLabel: { ...type.bodyStrong, color: colors.text },
  sizeLabelActive: { color: colors.onPrimary },
  description: { ...type.body, color: colors.textMuted, lineHeight: 22 },
  footer: {
    padding: spacing.lg,
    gap: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  cta: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  ctaDisabled: { backgroundColor: colors.textSubtle },
  ctaLabel: { ...type.bodyStrong, color: colors.onPrimary },
  ctaNote: { ...type.caption, color: colors.textSubtle, textAlign: 'center' },
});
