// Gets the ID of our region, Germany. Without it, Medusa sends no prices.

import { sdk } from './sdk';

/** The request, once we've sent it. Everyone who asks gets the same answer, so we send it only once. */
let regionRequest: Promise<string> | undefined;

/**
 * Asks Medusa the first time. After that it returns the same answer, because our region never changes.
 * Used in: products.ts for every product request, and cart.ts for a new cart.
 *
 * @throws if Medusa has no region or can't be reached
 */
export function getRegionId(): Promise<string> {
  regionRequest ??= sdk.store.region
    .list()
    .then(({ regions }) => {
      if (!regions[0]) throw new Error('Medusa has no region, so there are no prices.');
      return regions[0].id;
    })
    .catch((error) => {
      regionRequest = undefined; // forget the failed request, so the next call can try again
      throw error;
    });
  return regionRequest;
}
