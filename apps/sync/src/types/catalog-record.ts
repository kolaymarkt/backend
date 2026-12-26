/**
 * THE CONTRACT: the shape of a product that the shop backend (Medusa) accepts.
 *
 * One `CatalogRecord` is one product in the shop: names, category, price, pack size, label.
 * sync fills it from Reybex and sends it to Medusa.
 *
 * The shape is defined in the backend, in apps/backend/src/catalog/types.ts. This file only
 * passes it on. All other files of sync import it from here, so the path to the backend is
 * written down in one place only. If someone changes the contract in the backend,
 * `pnpm typecheck` shows an error in sync. So the two can't become different without us noticing.
 */
import type { Localized } from '../../../backend/src/catalog/types.ts';

export type { Allergen, CatalogRecord, FoodText, Localized, Nutrition } from '../../../backend/src/catalog/types.ts';

/**
 * The languages of the app: 'de' | 'tr' | 'en'.
 * `keyof Localized` means: the field names of `Localized`. So the list comes from the contract.
 */
export type Language = keyof Localized;
