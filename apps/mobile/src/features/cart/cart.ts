// The only place that talks to Medusa about the cart: loading it, adding products, changing and removing them.

import { FetchError } from '@medusajs/js-sdk';
import { Storage } from 'expo-sqlite/kv-store';
import type { MedusaCart } from '../../medusa/medusaInterfaces';
import { toMoney } from '../../medusa/money';
import { getRegionId } from '../../medusa/region';
import { sdk } from '../../medusa/sdk';
import type { Cart } from './cartInterfaces';

/**
 * The smallest order we deliver. From here on, delivery is free as well (decision B39).
 * Used in: MinimumOrder.tsx.
 */
export const MINIMUM_ORDER = toMoney(30);

/** The phone remembers only the cart's ID, under this name. What's in the cart is saved in Medusa. */
const CART_ID_KEY = 'cartId';

/** What we want back from Medusa. Without this list, it sends the whole cart, with addresses and taxes. */
const CART_FIELDS =
  'item_total,items.id,items.variant_id,items.product_id,items.product_title,items.quantity,items.total';

/** The cart before anything is in it. */
const EMPTY_CART: Cart = { items: [], total: toMoney(0) };

/**
 * Turns Medusa's cart into ours: clear names, prices in cents (20.93 becomes 2093), and always a list of items.
 * That way only this file has to know how Medusa does it, and the screens stay simple.
 * The totals always come from Medusa. The phone never adds up prices itself.
 * Used in: getCart() and setQuantity() below, for every answer from Medusa.
 */
function toCart({ items, item_total }: MedusaCart): Cart {
  return {
    items: (items ?? []).map((item) => ({
      id: item.id,
      variantId: item.variant_id,
      productId: item.product_id,
      name: item.product_title,
      quantity: item.quantity,
      total: toMoney(item.total),
    })),
    total: toMoney(item_total),
  };
}

/**
 * Loads the customer's cart. If there isn't one yet, or Medusa no longer knows it, they get an empty one.
 * Used in: cartQuery in cartQueries.ts. The screens get the cart from there.
 *
 * @throws if Medusa can't be reached. The screen then shows an error, so nobody thinks their cart is gone.
 */
export async function getCart(): Promise<Cart> {
  const cartId = Storage.getItemSync(CART_ID_KEY);
  if (!cartId) return EMPTY_CART;
  try {
    const { cart } = await sdk.store.cart.retrieve(cartId, { fields: CART_FIELDS });
    return toCart(cart as MedusaCart);
  } catch (error) {
    // 404 means that Medusa no longer knows this cart. We forget its ID, and the next + starts a new one.
    if (!(error instanceof FetchError && error.status === 404)) throw error;
    Storage.removeItemSync(CART_ID_KEY);
    return EMPTY_CART;
  }
}

/**
 * Starts a new cart in Medusa, remembers its ID on the phone and returns it.
 * We only do this for the first product. Otherwise Medusa would fill up with empty carts.
 * Used in: setQuantity() below, for the first product.
 */
async function createCart(): Promise<string> {
  const { cart } = await sdk.store.cart.create({ region_id: await getRegionId() });
  Storage.setItemSync(CART_ID_KEY, cart.id);
  return cart.id;
}

/**
 * Sets how many pieces of a size are in the cart. The number is the new total, not how many to add:
 *
 *   setQuantity(cart, 'variant_01MAWT…', 1)   puts one into the cart
 *   setQuantity(cart, 'variant_01MAWT…', 3)   makes it three, however many there were
 *   setQuantity(cart, 'variant_01MAWT…', 0)   takes it out
 *
 * If there's no cart yet, it creates one.
 * Components use useSetQuantity() instead, which also handles quick taps and errors.
 * Used in: useSetQuantity() in cartQueries.ts.
 *
 * @returns the cart as Medusa has it now
 * @throws if Medusa refuses or can't be reached
 */
export async function setQuantity(cart: Cart, variantId: string, quantity: number): Promise<Cart> {
  const existingItem = cart.items.find((item) => item.variantId === variantId);
  if (!existingItem && quantity === 0) return cart;

  const cartId = Storage.getItemSync(CART_ID_KEY) ?? (await createCart());
  const answerFields = { fields: CART_FIELDS };

  if (!existingItem) {
    const newItem = { variant_id: variantId, quantity };
    const { cart: changedCart } = await sdk.store.cart.createLineItem(cartId, newItem, answerFields);
    return toCart(changedCart as MedusaCart);
  }
  if (quantity === 0) {
    // After removing something, Medusa calls the cart `parent` instead of `cart`.
    const { parent: changedCart } = await sdk.store.cart.deleteLineItem(cartId, existingItem.id, answerFields);
    return toCart(changedCart as MedusaCart);
  }
  const { cart: changedCart } = await sdk.store.cart.updateLineItem(cartId, existingItem.id, { quantity }, answerFields);
  return toCart(changedCart as MedusaCart);
}
