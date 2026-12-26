// apps/mobile/src/lib/catalog.ts
//
// THE MEDUSA BOUNDARY for the storefront.
//
// Screens do not call the Store API directly and do not see Medusa's shapes.
// They get CatalogProduct, which is already resolved to one language and one
// price. Everything Medusa-specific — the region requirement, the decimal money,
// where the Turkish name is hidden — is handled once, here.
//
// That matters most for money: Medusa 2.x sends DECIMALS and the shared Money
// type is integer minor units, so there is exactly one conversion in the app and
// it lives at the edge, as the Money doc in @grocery/shared requires.

import type { Locale, Money } from '@grocery/shared';
import { sdk } from './sdk';

/** One buyable size. The detail screen offers these as the size choice. */
export interface CatalogVariant {
  id: string;
  sku: string;
  /** The buyable amount, e.g. "500 g". */
  unit?: string;
  price: Money | null;
}

/**
 * A single product with everything the detail screen shows.
 *
 * Separate from CatalogProduct because a list row must NOT carry descriptions
 * and every variant — that is 50x the payload for data no row displays.
 */
export interface CatalogProductDetail extends CatalogProduct {
  description?: string;
  /** Cheapest first. Medusa returns variants in insertion order, which is arbitrary. */
  variants: CatalogVariant[];
  /** Gallery images; `thumbnail` is the list image and may repeat here. */
  images: string[];
}

/** A product as the UI wants it: one name, one price, no Medusa vocabulary. */
export interface CatalogProduct {
  id: string;
  handle: string;
  /** Already resolved to the active locale. */
  name: string;
  thumbnail?: string;
  /** The buyable amount of the variant this price belongs to, e.g. "500 g". */
  unit?: string;
  /** Null when the variant carries no price for the region — a data bug worth showing. */
  price: Money | null;
}

const CURRENCY = 'EUR';

/**
 * Prices are REGION-SCOPED: without `region_id` the Store API returns products
 * whose `calculated_price` is null, which looks like missing data rather than a
 * missing parameter. There is one region (Europe/EUR) and it cannot change while
 * the app runs, so it is fetched once and reused.
 */
let regionIdOnce: Promise<string> | null = null;

function regionId(): Promise<string> {
  regionIdOnce ??= sdk.store.region
    .list()
    .then(({ regions }) => {
      const id = regions[0]?.id;
      if (!id) throw new Error('Backend has no region configured.');
      return id;
    })
    .catch((e) => {
      // Don't cache a rejection — the next retry would get the failure forever.
      regionIdOnce = null;
      throw e;
    });
  return regionIdOnce;
}

// `*variants.calculated_price` expands the price object; the bare dotted fields
// do not, which is why that one is starred and the rest are not.
const FIELDS = [
  'id',
  'title',
  'handle',
  'thumbnail',
  'metadata',
  'variants.id',
  'variants.sku',
  'variants.metadata',
  '*variants.calculated_price',
].join(',');

/**
 * Medusa 2.x carries money as a decimal (`calculated_amount: 8.99`); Money is
 * integer minor units. Rounding rather than truncating is load-bearing: 8.99*100
 * is 898.9999999999999 in binary floating point, and `Math.trunc` would price
 * that item one cent light.
 */
function toMinorUnits(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Medusa has no first-party second language on the product itself yet, so the
 * seed writes Turkish into metadata (`name_tr`) and German into the native
 * `title`. Falls back to German, which is always populated.
 *
 * Step 24 replaces this with Medusa's Translation Module.
 */
function localizedName(product: any, locale: Locale): string {
  const tr = product.metadata?.name_tr;
  return locale === 'tr' && typeof tr === 'string' && tr ? tr : product.title;
}

/** The cheapest priced variant — what a list row shows as "from" price. */
function cheapestVariant(product: any) {
  return (product.variants ?? [])
    .filter((v: any) => typeof v.calculated_price?.calculated_amount === 'number')
    .sort(
      (a: any, b: any) =>
        a.calculated_price.calculated_amount - b.calculated_price.calculated_amount
    )[0];
}

function toCatalogProduct(product: any, locale: Locale): CatalogProduct {
  const variant = cheapestVariant(product);
  const amount = variant?.calculated_price?.calculated_amount;

  return {
    id: product.id,
    handle: product.handle,
    name: localizedName(product, locale),
    thumbnail: product.thumbnail ?? undefined,
    unit: typeof variant?.metadata?.unit === 'string' ? variant.metadata.unit : undefined,
    price: typeof amount === 'number' ? { amount: toMinorUnits(amount), currency: CURRENCY } : null,
  };
}

/**
 * How many products to request per round trip.
 *
 * Not the catalog size — the catalog is fetched in full by looping below. This
 * is only how much arrives at a time. One 700-item request would work (Medusa
 * does not cap `limit`), but a single large response is the thing that times out
 * on a bad mobile connection, and a failure loses everything rather than a page.
 */
const PAGE_SIZE = 200;

/**
 * Sort field for the catalog. Not cosmetic — REQUIRED for correct paging.
 *
 * `limit`/`offset` re-runs the query per page, so without a deterministic sort
 * the database may return rows in a different order between page 1 and page 3,
 * which silently duplicates some products and drops others. The Store API
 * specifies no default order (verified: the response comes back in neither SKU,
 * title nor category order), so one has to be given.
 *
 * `handle` rather than `title`: it is unique, so there are no ties to break, and
 * ties are exactly where an unstable sort reorders rows between pages.
 *
 * This is CORRECTNESS, not presentation. What a shopper should actually see
 * first — by category, by popularity — is a Step 11 decision.
 */
const ORDER = 'handle';

/**
 * EVERY published product, for the shop list.
 *
 * The whole catalog is fetched deliberately: ~700 SKUs is roughly 0.8 MB of JSON
 * (~120 KB gzipped), and holding it makes search and category filtering local
 * and instant — including search over the Turkish name, which the Store API's
 * `q` cannot do because it lives in JSON metadata rather than a column.
 *
 * The loop exists because the response reports `count` (the true total) apart
 * from what it returned. A fixed `limit` silently truncates the moment the
 * catalog outgrows it — 700 products would quietly become 100, with no error and
 * a list that simply looks short. Paging until `count` is reached cannot do that.
 *
 * Throws on failure; the screen decides what a failure looks like.
 */
export async function fetchProducts(locale: Locale): Promise<CatalogProduct[]> {
  const region_id = await regionId();
  const collected: any[] = [];

  for (;;) {
    const { products, count } = await sdk.store.product.list({
      region_id,
      fields: FIELDS,
      order: ORDER,
      limit: PAGE_SIZE,
      offset: collected.length,
    });

    collected.push(...products);

    // Empty page guards against a loop if the server ever disagrees with itself
    // about `count`; the length check is the normal exit.
    if (products.length === 0 || collected.length >= count) break;
  }

  return collected.map((p) => toCatalogProduct(p, locale));
}

/** German is the native `description`; Turkish rides along in metadata. */
function localizedDescription(product: any, locale: Locale): string | undefined {
  const tr = product.metadata?.description_tr;
  if (locale === 'tr' && typeof tr === 'string' && tr) return tr;
  return product.description ?? undefined;
}

function toCatalogVariant(v: any): CatalogVariant {
  const amount = v.calculated_price?.calculated_amount;
  return {
    id: v.id,
    sku: v.sku,
    unit: typeof v.metadata?.unit === 'string' ? v.metadata.unit : undefined,
    price: typeof amount === 'number' ? { amount: toMinorUnits(amount), currency: CURRENCY } : null,
  };
}

/**
 * One product, for the detail screen.
 *
 * Variants are sorted by price because Medusa returns them in insertion order —
 * SKU 101 comes back 500 g, 2 kg, 1 kg, which would render size buttons in a
 * nonsensical order. Price ascending matches size ascending for every SKU in the
 * catalog and needs no unit parsing.
 */
export async function fetchProduct(
  id: string,
  locale: Locale
): Promise<CatalogProductDetail> {
  const { product } = await sdk.store.product.retrieve(id, {
    region_id: await regionId(),
    fields: `${FIELDS},description,images.url`,
  });

  const p = product as any;
  const variants: CatalogVariant[] = (p.variants ?? [])
    .map(toCatalogVariant)
    .sort((a: CatalogVariant, b: CatalogVariant) => {
      if (!a.price) return 1;
      if (!b.price) return -1;
      return a.price.amount - b.price.amount;
    });

  return {
    ...toCatalogProduct(p, locale),
    description: localizedDescription(p, locale),
    variants,
    images: (p.images ?? [])
      .map((i: any) => i.url)
      .filter((u: unknown): u is string => typeof u === 'string'),
  };
}
