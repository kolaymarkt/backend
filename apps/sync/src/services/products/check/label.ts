import type { ErpAttributeValue } from '../../../interfaces/erp.ts';
import type { FoodText, Nutrition } from '../../../types/catalog-record.ts';

/**
 * The label of one product: everything the customer has to know by law (LMIV), for example the
 * ingredients and the nutrition.
 *
 * Reybex sends the label as an unsorted list of about 20 values, each with a code:
 *
 *   LMIV_DE = "Rindfleisch, Salz"    NUT_FAT = 34.7    food_allergens = milk    …
 *
 * This class finds the right values in that list. The other files simply ask:
 *
 *   const label = new ProductLabel(values);
 *   label.nutrition()                  →  { basis: "100g", fat: 34.7, … }
 *   label.options('food_allergens')    →  ["milk", "gluten"]
 */
export class ProductLabel {
  /** The list from Reybex. The # makes it private, so everybody has to use the methods below. */
  readonly #labelValues: readonly ErpAttributeValue[];

  constructor(labelValues: readonly ErpAttributeValue[]) {
    this.#labelValues = labelValues;
  }

  /** All selected options of one code: options('food_allergens') → ["milk", "gluten"] */
  options(code: string): string[] {
    return this.#all(code).map(value => value.attributeOption?.optionCode ?? '');
  }

  /**
   * A text in all three languages. foodText('LMIV_STORAGE') looks for LMIV_STORAGE_DE, _TR and _EN.
   *
   * German is the text that counts by law. If it's missing, we show nothing at all, even if
   * there is a Turkish text.
   */
  foodText(code: string): FoodText | undefined {
    const germanText = this.#text(`${code}_DE`);
    return germanText ? { de: germanText, tr: this.#text(`${code}_TR`), en: this.#text(`${code}_EN`) } : undefined;
  }

  /**
   * The nutrition table. All numbers are "per 100 g" or "per 100 ml". If Reybex doesn't say
   * which of the two, the numbers mean nothing, and we leave out the whole table.
   */
  nutrition(): Nutrition | undefined {
    const basis = this.options('NUT_BASIS')[0] as Nutrition['basis'] | undefined;
    if (!basis) return undefined;

    return {
      basis,
      energyKj: this.#number('NUT_ENERGY_KJ'),
      energyKcal: this.#number('NUT_ENERGY_KCAL'),
      fat: this.#number('NUT_FAT'),
      saturatedFat: this.#number('NUT_SATFAT'),
      carbs: this.#number('NUT_CARBS'),
      sugars: this.#number('NUT_SUGARS'),
      protein: this.#number('NUT_PROTEIN'),
      salt: this.#number('NUT_SALT'),
      note: this.#text('NUT_NOTE'),
    };
  }

  /**
   * The company that the shop has to name by law (LMIV Art. 8): the manufacturer. But if the
   * manufacturer is outside the EU, it has to be the company that imported the product.
   *
   * Reybex doesn't tell us the country of the manufacturer. So we look at its name:
   *
   *   "Gazi GmbH, Stuttgart"           GmbH is an EU legal form  →  the manufacturer
   *   "ETI Gıda Sanayi ve Ticaret A.Ş."   Turkish                →  the importer
   *   "The Coca-Cola Company"          unclear                   →  the importer, to be safe
   */
  responsibleCompany(): string | undefined {
    const manufacturer = this.#text('FBO_HERSTELLER');
    const importer = this.#text('FBO_IMPORTEUR');
    // If only one of them is known, there is nothing to choose.
    if (!manufacturer || !importer) return manufacturer ?? importer;

    const isTurkish = /\bA\.\s?Ş\.|Türkei|Türkiye|Turkey/i.test(manufacturer);
    // `d\.\s?(d|o\.\s?o)\.` finds "d.d." and "d.o.o.", the legal forms in Croatia and Slovenia.
    const hasEuLegalForm = /\b(GmbH|KG|AG|SE|UG|OHG)\b|\be\.\s?K\.|\bB\.\s?V\.|\bd\.\s?(d|o\.\s?o)\./.test(manufacturer);
    return hasEuLegalForm && !isTurkish ? manufacturer : importer;
  }

  /**
   * true if a person has read the real pack. Only then may we say "contains no allergens".
   * Without that, an empty list can also mean that nobody has entered anything yet.
   */
  isCheckedForAllergens(): boolean {
    return this.#all('food_allergens_checked')[0]?.numberValue === 1;
  }

  /** All values with this code. The three methods below build on it. */
  #all(code: string): ErpAttributeValue[] {
    return this.#labelValues.filter(value => value.attribute?.attributeCode === code);
  }

  /** The text with this code, or undefined if it's missing or empty. */
  #text(code: string): string | undefined {
    return this.#all(code)[0]?.text?.trim() || undefined;
  }

  /** The number with this code, or undefined if it's missing. 0 stays 0, because "0 g fat" is real information. */
  #number(code: string): number | undefined {
    return this.#all(code)[0]?.decimalValue ?? undefined;
  }
}
