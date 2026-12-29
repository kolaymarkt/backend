// Our connection to the Medusa server. Every request goes through it.

import Medusa from '@medusajs/js-sdk';

/**
 * Use it like this: `sdk.store.product.list(…)` gets products, `sdk.store.cart.create(…)` starts a cart.
 *
 * Both values are public, because they are in the app on every phone.
 * The pk_ key only says which shop is asking.
 * Never put a secret here, like an sk_ key or a password.
 * Used in: products.ts, cart.ts and region.ts.
 */
export const sdk = new Medusa({
  baseUrl: 'https://api.kolaymarkt.de',
  publishableKey: 'pk_7333dce6ef73b5c5eb9a69c13b434cec42f245608a467f4a34510cb9febef484',
});
