// What Medusa sends us. With this, the editor can suggest field names and mark typos.

import type { Allergen, FoodText, Localized, Nutrition } from '../../../backend/src/catalog/types';

// These two come from the backend. We pass them on here, so only this file needs to know where the backend is.
export type { FoodText, Nutrition };

/**
 * A product with its sizes. Medusa has many more fields, these are the ones we use.
 *
 * This only describes the data, it doesn't check it. A field that we forget to ask for is simply
 * undefined, without an error. The list of all products, for example, comes without descriptions.
 */
export interface MedusaProduct {
  id: string;
  /** The name, in the language we asked for. */
  title: string;
  /** In the language we asked for. */
  description: string | null;
  thumbnail: string | null;
  /** The country code in small letters, like "tr". */
  origin_country: string | null;
  /** The brand. Medusa has no field for it, so we use its "collections". */
  collection?: { title: string } | null;
  categories?: MedusaCategory[] | null;
  images: { url: string }[] | null;
  /** A free field where we can save what we like. Our backend puts the food information here (catalog/upsert.ts). */
  metadata?: { food?: FoodInfo } | null;
  variants: MedusaVariant[] | null;
}

/** A department or a subcategory. There are only these two levels. */
export interface MedusaCategory {
  id: string;
  /** In the language we asked for. */
  name: string;
  handle: string;
  /** The department it belongs to. Null means that it is a department itself. */
  parent_category_id: string | null;
}

/** What the law wants customers to know about food (LMIV). Each text holds all languages. */
export interface FoodInfo {
  ingredients?: FoodText;
  storage?: FoodText;
  notes?: FoodText;
  /** A full sentence, like "Enthält Milch." If it's missing, we don't know. It never means "no allergens". */
  allergenNote?: Localized;
  allergens: Allergen[];
  mayContain?: Allergen[];
  /** True once a person has compared the allergens with the pack. */
  allergensChecked: boolean;
  nutrition?: Nutrition;
  manufacturer?: string;
}

/** A size you can buy, like the 500 g pack. Each one has its own price and barcode. */
export interface MedusaVariant {
  id: string;
  sku: string | null;
  ean: string | null;
  /** Also a free field. For a size, our backend puts the pack size here. */
  metadata?: { content?: Content } | null;
  /**
   * The price in our region, in euros, like 20.69. Our own prices are in cents (see money.ts).
   * It's only included if the request names our region.
   */
  calculated_price?: { calculated_amount: number | null };
}

/** How much is in the pack, as a number: 1 kg is { amount: 1000, unit: 'g' }. */
export interface Content {
  amount: number;
  unit: 'g' | 'ml' | 'piece' | 'm';
}

/** The cart. It has many more fields, but we only ask for these two. */
export interface MedusaCart {
  /** The price of everything together, in euros. With VAT, without delivery. */
  item_total: number;
  items: MedusaCartItem[] | null;
}

/** One product in the cart. */
export interface MedusaCartItem {
  id: string;
  variant_id: string;
  product_id: string;
  /** Saved when the product was added, so it stays German. */
  product_title: string;
  quantity: number;
  /** The price of all its pieces together, in euros. */
  total: number;
}
