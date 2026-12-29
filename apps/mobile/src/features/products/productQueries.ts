// Loads the shop for the screens and remembers it, so customers don't wait twice for the same thing.

import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { Locale } from '@grocery/shared';
import { appMemory } from '../../medusa/appMemory';
import type { CatalogProductDetail } from './productInterfaces';
import { findProduct, getCatalog, getProduct } from './products';

/**
 * The whole shop in one language. It's loaded once, and then every screen gets it from memory:
 *
 *   const { data: departments } = useQuery(catalogQuery('de'));
 *
 * Each language is remembered separately, so switching back is instant.
 * Used in: app/_layout.tsx, (shop)/index.tsx, [handle].tsx, cart.tsx, ProductInfo.tsx, and productQuery() below.
 */
export const catalogQuery = (locale: Locale) =>
  queryOptions({
    queryKey: ['catalog', locale],
    queryFn: () => getCatalog(locale),
    // When the language changes, the old texts stay until the new ones are here.
    // That way the screen is never empty.
    placeholderData: keepPreviousData,
  });

/**
 * One product with all its details, for the product page.
 * Used in: product/[id].tsx, to show the product.
 */
export const productQuery = (productId: string, locale: Locale) =>
  queryOptions({
    queryKey: ['product', productId, locale],
    queryFn: () => getProduct(productId, locale),
    // We already know name, price and photo from the card.
    // The page starts with those and adds the rest when it arrives.
    placeholderData: (): CatalogProductDetail | undefined => {
      const loadedShop = appMemory.getQueryData(catalogQuery(locale).queryKey) ?? [];
      const productFromCard = findProduct(loadedShop, productId);
      return productFromCard && { ...productFromCard, images: [], variants: [] };
    },
  });
