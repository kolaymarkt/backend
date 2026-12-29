// The only place that asks Medusa for products and departments, and turns the answers into our own format.

import type { Locale } from '@grocery/shared';
import type { MedusaCategory, MedusaProduct } from '../../medusa/medusaInterfaces';
import { toMoney } from '../../medusa/money';
import { getRegionId } from '../../medusa/region';
import { sdk } from '../../medusa/sdk';
import type { CatalogProduct, CatalogProductDetail, CatalogVariant, Category } from './productInterfaces';

/** How Medusa writes our three languages. The same codes are in LOCALE in apps/backend/src/shop.ts. */
const MEDUSA_LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-US' };

/**
 * Asks Medusa to answer in this language.
 * Used in: getAllProducts(), getCatalog() and getProduct() below, for every request.
 */
const inLanguage = (locale: Locale) => ({ 'x-medusa-locale': MEDUSA_LOCALE[locale] });

// What we want back from Medusa: first for a card, then with the extra fields for the product page.
// `*` means "everything in it". Medusa silently leaves out
// single fields like 'variants.metadata' (Warnings.md #74).
const CARD_FIELDS =
  'id,title,thumbnail,collection.title,*categories,*variants,*variants.calculated_price';
const DETAIL_FIELDS = `${CARD_FIELDS},description,origin_country,metadata,images.url`;

/**
 * Turns the sizes of a product into our format, cheapest first. Medusa sends them in no useful order.
 * The price is in cents: 2.09 becomes 209. If a size has no price, it's null.
 * Used in: toCatalogProduct() for the cheapest size, and getProduct() for all of them.
 */
function toCatalogVariants(product: MedusaProduct): CatalogVariant[] {
  const variants = (product.variants ?? []).map((variant) => {
    const euros = variant.calculated_price?.calculated_amount;
    return {
      id: variant.id,
      sku: variant.sku ?? '',
      ean: variant.ean ?? undefined,
      price: euros == null ? null : toMoney(euros),
      content: variant.metadata?.content,
    };
  });
  // Sizes without a price count as extremely expensive, so they end up last.
  const priceInCents = (variant: CatalogVariant) => variant.price?.amount ?? Number.MAX_SAFE_INTEGER;
  return variants.sort((a, b) => priceInCents(a) - priceInCents(b));
}

/**
 * Turns Medusa's product into what a card needs. The price is the one of the cheapest size.
 * Used in: getCatalog() for every product in the shop, and getProduct() for the product page.
 */
function toCatalogProduct(product: MedusaProduct): CatalogProduct {
  const [cheapestVariant] = toCatalogVariants(product);
  return {
    id: product.id,
    name: product.title,
    brand: product.collection?.title,
    thumbnail: product.thumbnail ?? undefined,
    price: cheapestVariant?.price ?? null,
    content: cheapestVariant?.content,
    variantId: cheapestVariant?.id,
  };
}

/**
 * Loads all products, 200 at a time. For 542 products, that's three requests.
 * Used in: getCatalog() below.
 */
async function getAllProducts(locale: Locale): Promise<MedusaProduct[]> {
  const region_id = await getRegionId();
  const loadedProducts: MedusaProduct[] = [];

  for (;;) {
    const { products, count: totalCount } = await sdk.store.product.list(
      // The fixed order matters: without it, a product could come twice and another one not at all.
      { region_id, fields: CARD_FIELDS, order: 'handle', limit: 200, offset: loadedProducts.length },
      inLanguage(locale)
    );
    loadedProducts.push(...(products as MedusaProduct[]));
    if (products.length === 0 || loadedProducts.length >= totalCount) return loadedProducts;
  }
}

/**
 * Loads the whole shop: the departments with their subcategories and products. Empty ones are left out.
 * Loading it all at once means that customers can browse afterwards without waiting.
 *
 *   await getCatalog('de')  →  [{ handle: 'cheese', name: 'Käse', children: [ … ], products: [ … ] }, … ]
 *
 * Used in: catalogQuery() in productQueries.ts. The screens get the shop from there.
 */
export async function getCatalog(locale: Locale): Promise<Category[]> {
  const [allProducts, { product_categories: allCategories }] = await Promise.all([
    getAllProducts(locale),
    sdk.store.category.list(
      { fields: 'id,name,handle,parent_category_id', order: 'rank', limit: 500 },
      inLanguage(locale)
    ),
  ]);

  /**
   * Finds the categories directly below a parent, then does the same for each of those.
   * childrenOf(null) starts at the top, with the departments.
   * Used in: the last line of getCatalog(), and in itself for the subcategories.
   */
  const childrenOf = (parentId: string | null): Category[] =>
    (allCategories as MedusaCategory[])
      .filter((category) => category.parent_category_id === parentId)
      .map((category) => {
        const children = childrenOf(category.id);
        const ownProducts = allProducts.filter((product) =>
          product.categories?.some(({ id }) => id === category.id)
        );
        return {
          handle: category.handle,
          name: category.name,
          children,
          products: [...ownProducts.map(toCatalogProduct), ...children.flatMap((child) => child.products)],
        };
      })
      .filter((category) => category.products.length > 0);

  return childrenOf(null);
}

/**
 * Finds a product in the shop that's already loaded. Undefined if we no longer sell it.
 * Used in: cart.tsx for photo and translated name, and productQueries.ts for what we know from the card.
 */
export const findProduct = (departments: Category[], productId: string) =>
  departments.flatMap((department) => department.products).find((product) => product.id === productId);

/**
 * Loads one product with everything the product page shows.
 * Used in: productQuery() in productQueries.ts. The product page gets its product from there.
 *
 * @throws if the product doesn't exist or Medusa can't be reached
 */
export async function getProduct(productId: string, locale: Locale): Promise<CatalogProductDetail> {
  const response = await sdk.store.product.retrieve(
    productId,
    { region_id: await getRegionId(), fields: DETAIL_FIELDS },
    inLanguage(locale)
  );
  const product = response.product as MedusaProduct;

  return {
    ...toCatalogProduct(product),
    description: product.description ?? undefined,
    images: (product.images ?? []).map((image) => image.url),
    variants: toCatalogVariants(product),
    originCountry: product.origin_country ?? undefined,
    food: product.metadata?.food,
  };
}
