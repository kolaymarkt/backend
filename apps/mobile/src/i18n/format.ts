// Turns numbers into text as customers know it from the shelf, like "20,69 €" or "500 g".

import type { TFunction } from 'i18next';
import type { Money } from '@grocery/shared';
import type { Content } from '../medusa/medusaInterfaces';

/** Prices are compared per kilogram, per litre or per metre. */
const COMPARE_UNIT = { g: 'kg', ml: 'l', m: 'm' } as const;

/**
 * 34.7 becomes "34,7". We use a comma in all three languages, just like on the packs in Germany.
 * Used in: NutritionSection.tsx, and formatSize() below.
 */
export const formatNumber = (value: number) => String(value).replace('.', ',');

/**
 * 2069 cents become "20,69 €".
 * Used in: Price.tsx, SizeButton.tsx, CartItemRow.tsx, MinimumOrder.tsx, cart.tsx, and formatPricePerUnit() below.
 */
export const formatPrice = ({ amount }: Money) => `${(amount / 100).toFixed(2).replace('.', ',')} €`;

/**
 * 1000 g become "1 kg", 500 ml stay "500 ml", and 10 pieces become "10 Stück".
 * Used in: ProductCard.tsx, SizeAndPrice.tsx, SizeButton.tsx and CartItemRow.tsx.
 */
export function formatSize({ amount, unit }: Content, t: TFunction): string {
  if (unit === 'piece') return t('unit.piece', { count: amount });
  if (unit === 'm' || amount < 1000) return `${formatNumber(amount)} ${unit}`;
  return `${formatNumber(amount / 1000)} ${COMPARE_UNIT[unit]}`;
}

/**
 * The price of one kilogram, litre, metre or piece, so customers can compare packs.
 * The law wants it next to the price (PAngV).
 *
 *   3.45 € for 100 g        →  "34,50 €/kg"
 *   4.60 € for 10 pieces    →  "0,46 €/Stück"
 *
 * Used in: ProductCard.tsx and SizeAndPrice.tsx.
 */
export function formatPricePerUnit(price: Money, { amount, unit }: Content, t: TFunction): string {
  /** How many kilograms, litres, metres or pieces are in the pack. For 100 g it's 0.1. */
  const unitsInPack = unit === 'g' || unit === 'ml' ? amount / 1000 : amount;
  const pricePerUnit = { ...price, amount: Math.round(price.amount / unitsInPack) };
  return `${formatPrice(pricePerUnit)}/${unit === 'piece' ? t('unit.onePiece') : COMPARE_UNIT[unit]}`;
}
