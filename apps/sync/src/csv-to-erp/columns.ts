import type { CsvColumn } from '../types/csv-column.ts';

/**
 * EVERY COLUMN OF THE PRODUCT CSV, in the same order as in the file.
 *
 * The import and the update both use this list. It connects a CSV column with its place in Reybex:
 *
 *   { csv: 'fat_g', kind: 'number', attribute: 'NUT_FAT' }
 *     csv         the name of the column in the file
 *     kind        how Reybex stores the content. All kinds are explained in types/csv-column.ts
 *     attribute   Reybex's code for this label value
 *
 * The comment at the end of each line says what a cell may contain.
 * An empty cell always means "not stated". It never deletes anything in Reybex.
 *
 * All rules for filling in the CSV:
 * docs/data/products/productswithgtin/Product-csv-columns-and-decisions.md, section 3.
 */
export const COLUMNS = [
  // --- product
  { header: 'sku', kind: 'importOnly' },                                                           // 5 digits, zone 1-7 + running number: 20001. Required
  { header: 'gtin', kind: 'field', field: 'gtin' },                                                // barcode, digits only: 4017979051007. Required
  { header: 'brand', kind: 'reference', field: 'brand', table: 'brand' },                          // spelled exactly like the brand in Reybex: Egetürk
  { header: 'name_de', kind: 'field', field: 'name' },                                             // GERMAN text. Required. The main name in Reybex …
  { header: 'name_de', kind: 'name', language: 'de' },                                             // … and once more as the German translation
  { header: 'name_tr', kind: 'name', language: 'tr' },                                             // TURKISH text

  // --- selling
  { header: 'category_handle', kind: 'reference', field: 'matGroup', table: 'matGroup' },          // code of a subcategory: sucuk. Required
  { header: 'price_eur', kind: 'field', field: 'salesPriceGross', isNumber: true },                // gross, decimal comma, no € sign: 2,55. Required
  { header: 'inhalt', kind: 'field', field: 'capacityUnit', isNumber: true },                      // net pack size, in the unit of the next column: 500. Required
  { header: 'unit', kind: 'reference', field: 'basePriceUnit', table: 'unit' },                    // GR, ML, ST or M. Required
  { header: 'origin_code', kind: 'reference', field: 'countryOrigin', table: 'country' },          // 2-letter country code: TR, DE

  // --- texts on the label
  { header: 'ingredients_de', kind: 'text', attribute: 'LMIV_DE' },                                // GERMAN text
  { header: 'allergen_note_de', kind: 'text', attribute: 'LMIV_ALLERGEN_NOTE_DE' },                // GERMAN text, as printed on the pack
  { header: 'storage_de', kind: 'text', attribute: 'LMIV_STORAGE_DE' },                            // GERMAN text
  { header: 'note_de', kind: 'text', attribute: 'LMIV_NOTE_DE' },                                  // GERMAN text
  { header: 'fbo_manufacturer', kind: 'text', attribute: 'FBO_HERSTELLER' },                       // company name and address as printed, not translated
  { header: 'fbo_importer', kind: 'text', attribute: 'FBO_IMPORTEUR' },                            // company name and address as printed, not translated

  // --- nutrition per 100 g or 100 ml. Decimal comma, no thousands dot. 0 means: the pack says zero
  { header: 'energy_kj', kind: 'number', attribute: 'NUT_ENERGY_KJ' },                             // 1669
  { header: 'energy_kcal', kind: 'number', attribute: 'NUT_ENERGY_KCAL' },                         // 399
  { header: 'fat_g', kind: 'number', attribute: 'NUT_FAT' },                                       // 19,14
  { header: 'saturates_g', kind: 'number', attribute: 'NUT_SATFAT' },
  { header: 'carbs_g', kind: 'number', attribute: 'NUT_CARBS' },
  { header: 'sugars_g', kind: 'number', attribute: 'NUT_SUGARS' },
  { header: 'protein_g', kind: 'number', attribute: 'NUT_PROTEIN' },
  { header: 'salt_g', kind: 'number', attribute: 'NUT_SALT' },
  { header: 'nut_note_de', kind: 'text', attribute: 'NUT_NOTE' },                                  // GERMAN text, for what a number can't say: Zucker <0,5 g

  // --- allergens that the product CONTAINS: 1 or empty
  { header: 'alg_gluten', kind: 'flag', attribute: 'food_allergens', option: 'gluten' },
  { header: 'alg_crustaceans', kind: 'flag', attribute: 'food_allergens', option: 'crustaceans' },
  { header: 'alg_egg', kind: 'flag', attribute: 'food_allergens', option: 'egg' },
  { header: 'alg_fish', kind: 'flag', attribute: 'food_allergens', option: 'fish' },
  { header: 'alg_peanut', kind: 'flag', attribute: 'food_allergens', option: 'peanut' },
  { header: 'alg_soy', kind: 'flag', attribute: 'food_allergens', option: 'soy' },
  { header: 'alg_milk', kind: 'flag', attribute: 'food_allergens', option: 'milk' },
  { header: 'alg_nuts', kind: 'flag', attribute: 'food_allergens', option: 'nuts' },
  { header: 'alg_celery', kind: 'flag', attribute: 'food_allergens', option: 'celery' },
  { header: 'alg_mustard', kind: 'flag', attribute: 'food_allergens', option: 'mustard' },
  { header: 'alg_sesame', kind: 'flag', attribute: 'food_allergens', option: 'sesame' },
  { header: 'alg_sulphites', kind: 'flag', attribute: 'food_allergens', option: 'sulphites' },
  { header: 'alg_lupin', kind: 'flag', attribute: 'food_allergens', option: 'lupin' },
  { header: 'alg_molluscs', kind: 'flag', attribute: 'food_allergens', option: 'molluscs' },

  // --- follows from the columns above
  { header: 'department_handle', kind: 'importOnly' },                                             // code of the department above the category: cheese. Required
  { header: 'vat', kind: 'vat' },                                                                  // 7 or 19. Required
  { header: 'nut_basis', kind: 'choice', attribute: 'NUT_BASIS' },                                 // 100g or 100ml. Required if there is a nutrition number
  { header: 'traces', kind: 'options', attribute: 'food_traces' },                                 // MAY CONTAIN, allergen codes with commas: celery,mustard

  // --- translations
  { header: 'name_en', kind: 'name', language: 'en' },                                             // ENGLISH text
  { header: 'ingredients_tr', kind: 'text', attribute: 'LMIV_TR' },                                // TURKISH text
  { header: 'ingredients_en', kind: 'text', attribute: 'LMIV_EN' },                                // ENGLISH text
  { header: 'storage_tr', kind: 'text', attribute: 'LMIV_STORAGE_TR' },                            // TURKISH text
  { header: 'storage_en', kind: 'text', attribute: 'LMIV_STORAGE_EN' },                            // ENGLISH text
] as const satisfies readonly CsvColumn[];

/**
 * All column names from the list above: 'sku' | 'gtin' | 'brand' | …
 * With it, `pnpm typecheck` finds a typing mistake in COLUMNS_TO_UPDATE below.
 *
 * That only works because the list ends with `as const satisfies readonly CsvColumn[]`:
 * `as const` keeps the exact names (otherwise TypeScript only remembers "some text"), and
 * `satisfies` checks that every line is a correct CsvColumn.
 */
export type ColumnName = (typeof COLUMNS)[number]['header'];

/**
 * WHICH COLUMNS update-products-erp WRITES. To switch a column on or off, add or remove its name here.
 *
 * ⚠️ Be careful: for these columns, the CSV wins. What the staff changed in Reybex is overwritten.
 * After the first import, the data belongs to Reybex (B26), the price always (B11). That's why
 * name, price and brand are not in this list.
 */
export const COLUMNS_TO_UPDATE: ColumnName[] = [
  'inhalt', 'unit', 'allergen_note_de', 'storage_de', 'note_de', 'vat', 'traces', 'storage_tr', 'storage_en',
];
