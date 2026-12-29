// apps/backend/src/catalog/types.ts
//
// THE CONTRACT between a catalog source and Medusa.
//
// This shape deliberately mirrors the Reybex record shape documented in
// docs/handbook/reference/reybex/Reybex-api-and-field-mapping.md ("Target sync design"). The only source
// is Reybex: the separate sync service maps Reybex articles to CatalogRecord[]
// (checkArticle()) and hands them to upsertCatalog(). There is no mock source —
// the old products.json fixture was deleted 2026-11-14.
//
// Rules baked into this shape:
//   - `sku` is the ONLY stable identity (the join key). Not handle, not title.
//   - Prices are DECIMAL STRINGS, carried verbatim. See `price` below.
//   - `active: false` means deactivate, never delete — preserves order history.
//   - There is NO image field, and that is deliberate. See images.ts.
//   - There is NO weight or weighing field either. Everything is a
//     fixed-price portion; see the tombstone in CatalogRecord.
//   - There is NO supplier field. Who we buy from is not part of what we sell.

/** German VAT. Basic foodstuffs are 7%; non-food is 19%. */
export type TaxClass = "food_7" | "standard_19";

/**
 * A string carried in all three app languages. DE is the base (Reybex's base
 * field, and the legal language for food information); TR and EN are
 * translations.
 *
 * All three are REQUIRED: the app offers a full language switch (TR default,
 * DE and EN equal — B29, amended by B32). The sync fills TR and EN from the
 * same fallback ladder: Reybex translation (equal to DE = missing) → article
 * attribute → Medusa-owned text. If every rung is empty, the product is not
 * published; a gap is never filled with German (WARNINGS #38).
 */
export interface Localized {
  de: string;
  tr: string;
  en: string;
}

/**
 * The 14 allergen groups of LMIV Annex II. The values ARE the option codes of
 * the Reybex attribute `food_allergens` — copied without a transform (B31).
 * Labels come from the app's translation files, never from here.
 */
export type Allergen =
  | "gluten"
  | "crustaceans"
  | "egg"
  | "fish"
  | "peanut"
  | "soy"
  | "milk"
  | "nuts"
  | "celery"
  | "mustard"
  | "sesame"
  | "sulphites"
  | "lupin"
  | "molluscs";

/**
 * Food text per language: ingredients, storage, notes. NOT `Localized`: German
 * is the legal text, so TR and EN may be absent and the app then shows German
 * (B32 (7)).
 */
export interface FoodText {
  de: string;
  tr?: string;
  en?: string;
}

/**
 * Nutrition declaration per 100 g or 100 ml (LMIV Art. 30/32). Grams, except
 * the two energy values.
 *
 * Each value is optional because real labels print bounds such as "<0,3 g",
 * which a number cannot hold: that value is left out and stands in `note`.
 * A missing value means "not given", never 0.
 */
export interface Nutrition {
  basis: "100g" | "100ml";
  energyKj?: number;
  energyKcal?: number;
  fat?: number;
  saturatedFat?: number;
  carbs?: number;
  sugars?: number;
  protein?: number;
  salt?: number;
  note?: string;
}

/**
 * One buyable size of a product — the SKU level.
 *
 * Medusa carries `sku`, `price` and inventory on the VARIANT, never on the
 * product, so this is where those live. Reybex models the same split: a
 * Vater-Artikel with Variationen, each variation holding its own Artikelnummer.
 */
export interface CatalogVariant {
  /** JOIN KEY for everything priced or counted. Unique across the catalog. */
  sku: string;

  /**
   * The buyable amount: "500 g", "1 kg", "2 kg", "1 L".
   * Doubles as the Medusa option value, so it must be unique within a product.
   */
  unit: string;

  /** Decimal string, verbatim. See the note on price formats below. */
  price: string;

  /**
   * The same amount as `unit`, as a number, for the price per kg / l (PAngV).
   * Always in the small unit: 1 kg = 1000 g, 1.5 l = 1500 ml. Metres for
   * foil. Reybex: capacityUnit + basePriceUnit.
   */
  content?: { amount: number; unit: "g" | "ml" | "piece" | "m" };

  /**
   * The barcode printed on the pack (EAN / GTIN), digits only. Reybex: gtin.
   * Back since W40: the staff app reads only Medusa and has to recognise every
   * pack it scans. Absent for meat and loose produce, which get a scale label.
   */
  ean?: string;
}

/**
 * One product, in the shape the ERP speaks.
 *
 * Two levels, because both systems have two levels — flattening this would mean
 * the Reybex adapter has to *restructure* rather than just map fields.
 */
export interface CatalogRecord {
  /**
   * PRODUCT-level external key — Reybex's parent article number.
   *
   * Distinct from the variant SKUs below: this identifies the product across
   * syncs (stored on Medusa's `external_id`, the field that exists precisely
   * for this) and is also the IMAGE key, since photos are per product, not per
   * size — a 500 g and a 2 kg pack of the same thing share one photo.
   */
  sku: string;

  name: Localized;
  description?: Localized;

  /** Category slug — the leaf a shopper browses. Created on demand if missing. */
  categoryHandle: string;
  /** Display name for the category, used only when creating it. */
  categoryName: Localized;
  /** Position among its siblings, low first. Used only when creating it (B35). Reybex: matGroup.sortOrder. */
  categorySort?: number;

  /**
   * Parent department slug, omitted when this category IS a department.
   *
   * The shop tree is department → category and stops there: "Fleisch & Geflügel"
   * holding Hähnchen / Lamm / Rind / Innereien. Two levels because that is what
   * every grocery nav is, and because a deeper tree would need the sink to sort
   * creations topologically instead of in two passes.
   */
  categoryParentHandle?: string;
  /** Display name for the parent, used only when creating it. */
  categoryParentName?: Localized;
  categoryParentSort?: number;

  /**
   * The buyable sizes. Always at least one.
   *
   * `variants[].price` is a decimal STRING, verbatim from the source, because
   * this record does no arithmetic — it only carries a price to Medusa, and both
   * ends already agree on decimals (Medusa's `amount` is a BigNumberInput, which
   * parses strings exactly). Converting would be a lossy translation between two
   * parties who already speak the same language: German ERPs commonly hold net
   * prices at 4 decimals (VAT is computed from net), so integer cents would
   * silently round real money away.
   *
   * Integer cents ARE correct for the pricing engine (grams × €/kg, VAT — real
   * arithmetic, where floats drift). Different layer. Don't confuse the two.
   */
  variants: CatalogVariant[];

  taxClass: TaxClass;

  // PURGED 2026-09-01: `weightType` ("fixed" | "weighed" | "indeterminate")
  // and `avgUnitGrams` used to sit here, selecting a billing path and sizing
  // card pre-authorisations. The 2026-08-30 meat pivot deleted that model —
  // every product, meat included, is sold as a FIXED-PRICE PORTION, and a
  // portion's nominal weight is already the variant's `unit` ("500 g").
  //
  // Do not re-add them. The one weight the business still cares about is
  // `actual_g`, captured per ORDER LINE when the packer scans the scale label:
  // a fulfillment concern that never crosses this contract. Carcasses, cuts and
  // yield percentages stay out for the same reason — the ERP-side service
  // resolves those into sellable grams per SKU before Medusa ever sees them.

  brand?: string | null;
  tags?: string[];

  /** ISO 3166-1 alpha-2 code ("TR"), never a country name (B30). */
  originCountry?: string;

  // --- Food information (LMIV, B31). Absent for non-food. ---
  // The mobile app has its own copy of these fields and their types (medusaInterfaces.ts).
  // If you rename one here, change it there too.

  ingredients?: FoodText;
  nutrition?: Nutrition;

  /**
   * The one company the shop must name (LMIV Art. 8, 9): name and address as
   * printed on the pack, never translated. Reybex keeps manufacturer and
   * importer apart; the sync sends the importer here when the manufacturer sits
   * outside the EU.
   */
  manufacturer?: string;

  /** How to store it, before and after opening (LMIV Art. 25). Reybex: LMIV_STORAGE_DE / _TR / _EN. */
  storage?: FoodText;

  /** Other statements from the pack: "Enthält eine Phenylalaninquelle", "Vegan". Reybex: LMIV_NOTE_DE. */
  notes?: FoodText;

  /**
   * The finished allergen sentence: "Enthält Gluten und Milch." The sync builds
   * it from the codes below (apps/sync/src/services/products/check/allergen-note.ts), so the two
   * cannot contradict each other. Show it as it is; use the codes for filters.
   *
   * Absent = nothing may be said: no allergen is listed and nobody has read the
   * pack. Never replace that with "no allergens".
   */
  allergenNote?: Localized;

  /** What the product CONTAINS. Traces go into `mayContain`, never here. */
  allergens: Allergen[];

  /**
   * "Kann Spuren von … enthalten" — a cross-contamination warning, not an
   * ingredient. A list of codes like `allergens`, not the printed sentence.
   * Reybex: food_traces.
   */
  mayContain?: Allergen[];

  /**
   * true = a person has read the pack. Required, because an empty `allergens`
   * is only a promise when this is true:
   *
   *   checked, not in the list   → verified absent ("free from" allowed)
   *   not checked, not in list   → unknown, say nothing
   *   in the list                → contains, checked or not
   */
  allergensChecked: boolean;

  /** false → deactivate in Medusa (status: draft). Never hard-delete. */
  active: boolean;
}

/**
 * A catalog source. `checkArticle()` (in the sync service) implements it;
 * upsertCatalog() does not care which source produced the records.
 */
export interface CatalogSource {
  /** Human name, for logging: "reybex". */
  readonly name: string;
  fetch(): Promise<CatalogRecord[]>;
}
