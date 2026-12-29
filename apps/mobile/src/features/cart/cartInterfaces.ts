// What a cart looks like in our app. A good place to start reading.

import type { Money } from '@grocery/shared';

/** The customer's cart. cart.ts builds it from Medusa's answer. */
export interface Cart {
  items: CartItem[];
  /** The price of everything together, without delivery. */
  total: Money;
}

/** One product in the cart, for example "3 × Apricot Jam 270 g". */
export interface CartItem {
  /** Medusa's ID for this entry. We need it to change or remove it. */
  id: string;
  variantId: string;
  productId: string;
  /** Always German. We only show it if the product is no longer in the shop. */
  name: string;
  quantity: number;
  /** The price of all its pieces together. */
  total: Money;
}
