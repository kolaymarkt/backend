/**
 * What we get from Reybex. Each interface describes one kind of data exactly as Reybex sends it.
 *
 * Reybex sends many more fields. Only those that we use are listed here.
 *
 * A `?` and `| null` stand behind almost every field, because nobody in Reybex is forced to
 * fill it in. TypeScript then reminds us to think about the empty case.
 */

/**
 * A link to an entry in another Reybex table, for example the brand of an article:
 * { id: 1797797169031001, code: "EGETURK", name: "Egetürk" }
 */
export interface ErpReference {
  id: number;
  code?: string | null;
  name?: string | null;
}

/** The name of a product or category in one language: { id: 7, language: "tr", name: "Beyaz Peynir" } */
export interface ErpTranslation {
  id: number;
  language: string;
  name?: string | null;
}

/**
 * One product as Reybex stores it (table "material").
 * The label (ingredients, allergens, nutrition) is not in here. Reybex keeps it in another table,
 * see ErpAttributeValue.
 */
export interface ErpArticle {
  /** Reybex's own number for the article. It's different after the tenant is wiped, so we never save it. */
  id: number;
  /** Our article number, for example "20001". The only thing that connects Reybex and Medusa. */
  sku?: string | null;
  /** The German name. All languages, German included, are in `translations`. */
  name?: string | null;
  /** true = deleted. Reybex keeps deleted articles and only sets this mark. */
  isDelete?: boolean;
  /** The status. Only the code "aktiv" means that the article may be sold. */
  matStatus?: ErpReference | null;
  /** The price in euros that the customer pays, VAT included: 20.69 */
  salesPriceGross?: number | null;
  /** The VAT rate, stored twice: `vatKey` is "U7" or "U19" … */
  vatKey?: ErpReference | null;
  /** … and this must be true for U7 and false for U19. People set both by hand, so they can contradict each other. */
  isVatKeyReduced?: boolean | null;
  /** The category, for example "sucuk". */
  matGroup?: ErpReference | null;
  /** The brand, for example "Egetürk". */
  brand?: ErpReference | null;
  /** The country of origin. Its code has two letters: "TR". */
  countryOrigin?: ErpReference | null;
  /** The barcode on the pack (EAN), digits only. */
  gtin?: string | null;
  /** The pack size in two fields: the amount, for example 500 … */
  capacityUnit?: number | null;
  /** … and the unit, for example "GR" for grams. */
  basePriceUnit?: ErpReference | null;
  /** The product name, one entry per language. */
  translations?: ErpTranslation[] | null;
}

/**
 * ONE value on the label of an article (table "materialAttributeValue").
 * Reybex calls these values "attributes". An article has about 20 of them:
 *
 *   { attribute: { attributeCode: "NUT_FAT" }, decimalValue: 34.7 }
 *   { attribute: { attributeCode: "LMIV_DE" }, text: "Rindfleisch, Salz" }
 *   { attribute: { attributeCode: "food_allergens" }, attributeOption: { optionCode: "milk" } }
 *
 * `attribute` says what it is. The content is in exactly one of the last four fields.
 * A product with three allergens has three such values with the code "food_allergens".
 */
export interface ErpAttributeValue {
  id: number;
  /** The article it belongs to. */
  material?: { id: number } | null;
  /** What this value is about, for example "NUT_FAT". */
  attribute?: { id: number; attributeCode?: string | null } | null;

  /** Content of a text, for example the ingredients. */
  text?: string | null;
  /** Content of a number with decimals, for example 34.7 g of fat. */
  decimalValue?: number | null;
  /** Content of a whole number. We only use it for "food_allergens_checked": 0 or 1. */
  numberValue?: number | null;
  /** Content of a choice from a list, for example "milk". */
  attributeOption?: { id: number; optionCode?: string | null } | null;
}

/** An article together with all its label values. Reybex sends them separately, readArticlesErp() joins them. */
export interface ArticleWithValues {
  article: ErpArticle;
  labelValues: ErpAttributeValue[];
}

/** A category such as "Sucuk", or a department such as "Wurst & Aufschnitt" (both in table "matGroup"). */
export interface ErpCategory {
  id: number;
  code: string;
  name?: string | null;
  /** The department above this category. Empty if it is a department itself. */
  parentMatGroup?: ErpReference | null;
  /** The position in the shop: small numbers come first. */
  sortOrder?: number | null;
  translations?: ErpTranslation[] | null;
}
