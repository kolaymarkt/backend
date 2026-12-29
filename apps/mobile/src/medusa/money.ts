// Medusa counts in euros, our app counts in cents. This is where one becomes the other.

import type { Money } from '@grocery/shared';

/**
 * Turns euros into cents:
 *
 *   toMoney(20.93)  →  { amount: 2093, currency: 'EUR' }
 *
 * Rounded, because computers calculate decimals slightly wrong: for them, 8.99 * 100 is 898.9999.
 * Used in: products.ts for prices, and cart.ts for totals.
 */
export const toMoney = (euros: number): Money => ({ amount: Math.round(euros * 100), currency: 'EUR' });
