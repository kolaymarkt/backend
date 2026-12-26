import type { ErpArticle } from '../../../interfaces/erp.ts';

/** The units of the shop: grams, millilitres, pieces, metres. We always use the small ones, never kg or litres. */
type Unit = 'g' | 'ml' | 'piece' | 'm';

/** How much is in the pack, once for people and once for calculating. */
export interface PackSize {
  /** What the customer reads: "500 g", "1,5 l", "10 Stück". */
  label: string;
  /** The same as a number: { amount: 1500, unit: 'ml' }. The app calculates the price per litre with it. */
  content: { amount: number; unit: Unit };
}

/**
 * How to turn a Reybex unit into ours. Our staff should only enter GR and ML. But somebody may
 * type KG or L, so we convert: 0.4 KG × 1000 = 400 g.
 */
const UNITS: Record<string, { unit: Unit; factor: number }> = {
  GR: { unit: 'g', factor: 1 },
  KG: { unit: 'g', factor: 1000 },
  ML: { unit: 'ml', factor: 1 },
  L: { unit: 'ml', factor: 1000 },
  ST: { unit: 'piece', factor: 1 },
  M: { unit: 'm', factor: 1 },
};

/**
 * Finds out how much is in the pack of an article.
 *
 *   1000 and "GR"  →  { label: "1 kg", content: { amount: 1000, unit: "g" } }
 *
 * @returns undefined if the amount is missing or 0, or if we don't know the unit
 */
export function packSize(article: ErpArticle): PackSize | undefined {
  const erpUnit = UNITS[article.basePriceUnit?.code ?? ''];
  if (!erpUnit || !article.capacityUnit || article.capacityUnit < 0) return undefined;

  const amount = roundTo3Digits(article.capacityUnit * erpUnit.factor);
  return { label: labelFor(amount, erpUnit.unit), content: { amount, unit: erpUnit.unit } };
}

/** Writes the size like on a price tag: 400 g → "400 g", but 1080 g → "1,08 kg". */
function labelFor(amount: number, unit: Unit): string {
  if (unit === 'piece') return `${withComma(amount)} Stück`;
  if (unit === 'm' || amount < 1000) return `${withComma(amount)} ${unit}`;
  return `${withComma(amount / 1000)} ${unit === 'g' ? 'kg' : 'l'}`;
}

/** 1.5 → "1,5". German and Turkish both use a comma. */
const withComma = (amount: number) => String(roundTo3Digits(amount)).replace('.', ',');

/**
 * Computers make tiny mistakes with decimals: 1.005 * 1000 gives 1004.9999999999999.
 * Rounding to three digits removes them.
 */
const roundTo3Digits = (amount: number) => Math.round(amount * 1000) / 1000;
