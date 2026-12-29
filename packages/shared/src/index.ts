// packages/shared/src/index.ts

/** The languages of the app. */
export type Locale = "tr" | "de" | "en";

export const LOCALES: readonly Locale[] = ["de", "tr", "en"] as const;

export const DEFAULT_LOCALE: Locale = "de";

/**
 * Money is an integer minor-unit amount (e.g. euro cents) plus a currency code.
 *
 * Integer minor units for FLOAT-SAFETY, not to match Medusa. Medusa v2 uses
 * DECIMALS (`amount` is a `BigNumberInput`; `amount: 10` means €10.00) — only
 * Medusa v1 stored cents. An earlier version of this comment claimed cents
 * "match how Medusa represents amounts", which is false for 2.x and had already
 * propagated into the build plan and the catalog seed.
 *
 * Cents earn their keep wherever money is COMPUTED — VAT at 7%/19%, order
 * totals, the €30 minimum / €75 free-delivery thresholds — because 4.99 is not
 * exactly representable in binary floating point and the error compounds.
 * (This list used to lead with "weighed line items (grams × €/kg)"; the
 * 2026-08-30 meat pivot deleted per-kg billing, so no such line item exists.)
 *
 * They are wrong wherever money is merely CARRIED: `catalog/types.ts` holds the
 * price as a verbatim decimal string, since converting would be a lossy no-op
 * between two parties that already agree on decimals.
 *
 * Converting to Medusa's decimals belongs at the Medusa boundary — one place,
 * explicit. Don't "simplify" it away.
 */
export interface Money {
  /** Amount in the currency's minor unit (e.g. euro cents). */
  amount: number;
  /** ISO 4217 currency code, e.g. "EUR". */
  currency: string;
}

/** Localized string: one value per supported locale. */
export type Localized<T = string> = Record<Locale, T>;
