// The page of a product. One file is enough for all of them: /product/prod_01MAWT… opens it with the ID "prod_01MAWT…".

import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorState, LoadingState } from '../../components/ScreenState';
import { Skeleton } from '../../components/Skeleton';
import { AddToCartButton } from '../../features/cart/AddToCartButton';
import { ProductInfo } from '../../features/products/ProductInfo';
import { productQuery } from '../../features/products/productQueries';
import { SizeAndPrice } from '../../features/products/SizeAndPrice';
import { useLocale } from '../../i18n/useLocale';
import { shared } from '../../sharedStyles';
import { spacing } from '../../theme';

/**
 * Shows everything about a product, with the cart button always in reach at the bottom.
 * Name, price and photo appear at once, because we know them from the card.
 * Grey lines fill the gap until the rest arrives.
 * A product without a price can't be bought, so it has no button.
 * Top-level page, no other file imports it. Expo Router opens it for links to /product/…, in ProductCard.tsx.
 */
export default function ProductScreen() {
  const { t } = useTranslation();
  const { bottom: bottomSpace } = useSafeAreaInsets(); // keeps the button above the swipe bar of an iPhone
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: product, isPending, isLoadingError, isPlaceholderData, refetch } = useQuery(
    productQuery(id, useLocale())
  );

  /** The size the customer picked. Undefined means they haven't picked one yet. */
  const [chosenVariantId, setChosenVariantId] = useState<string>();

  if (isPending) return <LoadingState message={t('productPage.loading')} />;
  if (isLoadingError) return <ErrorState message={t('productPage.error')} onRetry={refetch} />;

  const photo = product.images[0] ?? product.thumbnail;
  // Until they pick one, we show the cheapest size.
  const variantId = chosenVariantId ?? product.variantId;

  return (
    <View style={shared.screen}>
      <Stack.Screen options={{ title: product.brand ?? '' }} />

      <ScrollView contentContainerStyle={styles.content}>
        {/* The card's small photo is already on the phone. We show it until the large one has loaded. */}
        <Image source={photo} placeholder={product.thumbnail} style={styles.photo} transition={200} />
        <Text accessibilityRole="header" style={shared.title}>
          {product.name}
        </Text>
        <SizeAndPrice product={product} variantId={variantId} onChoose={setChosenVariantId} />
        {isPlaceholderData ? <Skeleton /> : <ProductInfo product={product} />}
      </ScrollView>

      {/* This isn't part of the scrolling content, so the button is always in reach. */}
      <View style={[shared.lineAbove, styles.buyBar, { paddingBottom: bottomSpace + spacing.sm }]}>
        {variantId && product.price ? <AddToCartButton variantId={variantId} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
  photo: { width: '100%', aspectRatio: 1, marginBottom: spacing.lg },
  buyBar: { paddingTop: spacing.sm, paddingHorizontal: spacing.lg },
});
