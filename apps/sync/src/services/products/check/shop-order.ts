import type { CatalogRecord } from '../../../types/catalog-record.ts';

/** A category without a position gets the biggest possible number, so it comes last. */
const LAST_POSITION = Number.MAX_SAFE_INTEGER;

/**
 * Sorts the products like the shop shows them: first by department, then by category, then by SKU.
 * Medusa creates the categories in this order.
 */
export function sortForShop(products: CatalogRecord[]): CatalogRecord[] {
  return products.toSorted((productA, productB) =>
    // Each line gives a negative number (A first), a positive number (B first) or 0 (equal).
    // `||` goes on to the next line if the result is 0.
    (productA.categoryParentSort ?? LAST_POSITION) - (productB.categoryParentSort ?? LAST_POSITION)
    || (productA.categorySort ?? LAST_POSITION) - (productB.categorySort ?? LAST_POSITION)
    || productA.sku.localeCompare(productB.sku));
}

/** Keeps only the first product of each category. */
export function onePerCategory(products: CatalogRecord[]): CatalogRecord[] {
  return [...Map.groupBy(products, product => product.categoryHandle).values()].map(([firstProduct]) => firstProduct!);
}
