import type { Language } from './catalog-record.ts';
import type { ErpTable } from './erp-ids.ts';

/**
 * One line of the CSV as an object. The key is the column name, the value is the text in the cell:
 * { sku: "20001", brand: "Egetürk", price_eur: "20,69", … }
 */
export type CsvRow = Record<string, string>;

/**
 * Describes one column of the CSV: what is its name, and where does its content go in Reybex?
 *
 *   { header: 'fat_g', kind: 'number', attribute: 'NUT_FAT' }
 *   → the column "fat_g" contains a number, and Reybex stores it as the label value NUT_FAT
 *
 * `header` is the column name, as it stands in the first line of the CSV. `kind` says how Reybex stores the content. Each kind needs different
 * extra information, and TypeScript checks that it is there. The complete list is in csv-to-erp/columns.ts.
 */
export type CsvColumn = { header: string } & (
  /**
   * A simple field of the article itself, for example the barcode.
   * With `isNumber`, "20,69" is turned into the number 20.69 first.
   */
  | { kind: 'field'; field: 'gtin' | 'name' | 'salesPriceGross' | 'capacityUnit'; isNumber?: boolean }
  /**
   * A field of the article that points to an entry in another table, for example the brand.
   * `table` says in which table we find the id.
   */
  | { kind: 'reference'; field: 'brand' | 'matGroup' | 'basePriceUnit' | 'countryOrigin'; table: ErpTable }
  /** The VAT rate, 7 or 19. It has its own kind, because Reybex needs two fields for it. */
  | { kind: 'vat' }
  /** The product name in one language. Reybex keeps the names in a table of their own, one row per language. */
  | { kind: 'name'; language: Language }
  /** A text on the label, for example the ingredients. */
  | { kind: 'text'; attribute: string }
  /** A number on the label, for example the grams of fat. */
  | { kind: 'number'; attribute: string }
  /** Exactly one choice from a fixed list, for example "100g" or "100ml". */
  | { kind: 'choice'; attribute: string }
  /**
   * One single option of a list. The cell contains 1 or nothing. "1" in the column alg_milk means:
   * add the option "milk" to the attribute "food_allergens".
   */
  | { kind: 'flag'; attribute: string; option: string }
  /** Several options in one cell, separated by commas: "celery,mustard". */
  | { kind: 'options'; attribute: string }
  /**
   * A column that is never written as a value. `sku` only finds the article, and
   * `department_handle` only helps the import to choose between food and non-food.
   */
  | { kind: 'importOnly' }
);
