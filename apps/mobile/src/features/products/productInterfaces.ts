// What a product looks like in our app. A good place to start reading.

import type { Money } from '@grocery/shared';
import type { Content, FoodInfo } from '../../medusa/medusaInterfaces';

/** Just enough for a card in a list. products.ts builds it from Medusa's answer. */
export interface CatalogProduct {
  id: string;
  name: string;
  brand?: string;
  thumbnail?: string;
  /** The price of the cheapest size, or null if Medusa has none. `content` belongs to the same size. */
  price: Money | null;
  content?: Content;
  /** The cheapest size. It's the one that + puts into the cart. */
  variantId?: string;
}

/** Everything the product page shows. */
export interface CatalogProductDetail extends CatalogProduct {
  description?: string;
  images: string[];
  /** The sizes to pick from, cheapest first. */
  variants: CatalogVariant[];
  /** The country code in small letters, like "tr". */
  originCountry?: string;
  food?: FoodInfo;
}

/** A size you can buy, like the 500 g pack. Medusa calls it a "variant". */
export interface CatalogVariant {
  id: string;
  /** Our article number, the same as in Reybex. */
  sku: string;
  ean?: string;
  price: Money | null;
  content?: Content;
}

/** A department like "Käse", or one of its subcategories. `handle` is its name in addresses, like "cheese". */
export interface Category {
  handle: string;
  name: string;
  children: Category[];
  /** All products in it, including those of its subcategories. */
  products: CatalogProduct[];
}
