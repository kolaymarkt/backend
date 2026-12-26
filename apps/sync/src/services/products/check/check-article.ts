import type { ArticleWithValues, ErpArticle, ErpAttributeValue, ErpCategory } from '../../../interfaces/erp.ts';
import type { Allergen, CatalogRecord } from '../../../types/catalog-record.ts';
import type { CheckResult } from '../../../types/check-result.ts';
import { allergenNote } from './allergen-note.ts';
import { ProductLabel } from './label.ts';
import { packSize } from './pack-size.ts';
import { missingTranslations, translate } from './translations.ts';

/**
 * Checks everything that Reybex has for ONE SKU. Normally that's exactly one article.
 * With two, the second would overwrite the first in the shop, so we send neither.
 * With none, the SKU doesn't exist in Reybex.
 */
export function checkSku(articles: ArticleWithValues[], categories: ReadonlyMap<number, ErpCategory>): CheckResult {
  if (articles.length !== 1) return { outcome: 'rejected', reason: `${articles.length} live articles in Reybex` };
  return checkArticle(articles[0]!.article, articles[0]!.labelValues, categories);
}

/**
 * THE MOST IMPORTANT FUNCTION OF THIS SERVICE. It checks one Reybex article, and if everything
 * is fine, it turns it into a product for the shop.
 *
 *   in     article      "20001", its price, brand, pack size …
 *          labelValues  its label: ingredients, allergens, nutrition …
 *          categories   all categories, to find the one of this article
 *   out    ready        the finished product
 *          skipped      must not be in the shop
 *          rejected     should be in the shop, but something important is missing
 *
 * It only calculates. It reads nothing and sends nothing, so we can test it without Reybex.
 * And it never guesses: if the VAT rate is unclear, for example, the product is rejected with the reason.
 */
export function checkArticle(
  article: ErpArticle,
  labelValues: readonly ErpAttributeValue[],
  categories: ReadonlyMap<number, ErpCategory>,
): CheckResult {
  const sku = article.sku?.trim() ?? '';
  const germanName = article.name?.trim() ?? '';

  // Check 1: may it be in the shop at all?
  const reasonNotForShop = whyNotForShop(sku, germanName);
  if (reasonNotForShop) return { outcome: 'skipped', reason: reasonNotForShop };

  // Check 2: the category. The shop has two levels: "Wurst & Aufschnitt" (department) and below it
  // "Sucuk" (category). A category without a parent is a department itself. A third level doesn't exist.
  const category = article.matGroup ? categories.get(article.matGroup.id) : undefined;
  if (!category) return { outcome: 'rejected', reason: 'no category' };

  const department = category.parentMatGroup ? categories.get(category.parentMatGroup.id) : undefined;
  if (department?.parentMatGroup) {
    return { outcome: 'rejected', reason: `category ${category.code} is more than two levels deep` };
  }

  // Check 3: the VAT rate.
  const taxClass = taxClassOf(article);
  if (!taxClass) {
    const vatKey = article.vatKey?.code ?? '(none)';
    return { outcome: 'rejected', reason: `VAT key ${vatKey} and "reduced" = ${article.isVatKeyReduced} do not fit together` };
  }

  // Check 4: the pack size. The customer has to see it, and the price per kg is calculated from it.
  const pack = packSize(article);
  if (!pack) {
    const [amount, unit] = [article.capacityUnit ?? '-', article.basePriceUnit?.code ?? '-'];
    return { outcome: 'rejected', reason: `no pack size (Inhalt ${amount}, Unit ${unit})` };
  }

  // The article is fine. From here on, we only collect the content of the product.
  const name = translate(article.translations, germanName);
  const categoryName = translate(category.translations, category.name ?? category.code);
  const categoryParentName = department && translate(department.translations, department.name ?? department.code);

  const label = new ProductLabel(labelValues);
  const allergens = label.options('food_allergens') as Allergen[];
  const mayContain = label.options('food_traces') as Allergen[];
  const allergensChecked = label.isCheckedForAllergens();
  const price = article.salesPriceGross ?? 0;

  const record: CatalogRecord = {
    sku,
    name,
    categoryHandle: category.code,
    categoryName,
    categorySort: category.sortOrder ?? undefined,
    categoryParentHandle: department?.code,
    categoryParentName,
    categoryParentSort: department?.sortOrder ?? undefined,
    // In Medusa, a product can have several sizes ("variants"), and SKU and price belong to the size.
    // With us, every size is its own Reybex article. So there is always exactly one variant.
    variants: [{
      sku,
      unit: pack.label,
      price: price.toFixed(2),
      content: pack.content,
      ean: article.gtin?.trim() || undefined,
    }],
    taxClass,
    brand: article.brand?.name ?? null,
    // Everything from here on can be missing in Reybex. A field that is `undefined` isn't sent at all.
    originCountry: article.countryOrigin?.code ?? undefined,
    ingredients: label.foodText('LMIV'),
    nutrition: label.nutrition(),
    manufacturer: label.responsibleCompany(),
    storage: label.foodText('LMIV_STORAGE'),
    notes: label.foodText('LMIV_NOTE'),
    allergens,
    mayContain: mayContain.length > 0 ? mayContain : undefined,
    allergensChecked,
    allergenNote: allergenNote({ allergens, mayContain, allergensChecked }),
    // Only products with `active: true` are visible in the shop. We have to check all three:
    // a deleted article can still say "aktiv" (WARNINGS #49), and Reybex allows a price of 0.
    active: !article.isDelete && article.matStatus?.code === 'aktiv' && price > 0,
  };

  return { outcome: 'ready', record, missing: missingTranslations({ name, categoryName, categoryParentName }) };
}

/**
 * Checks if an article must never appear in the shop (decision B25).
 * @returns the reason, or undefined if the article is fine
 */
function whyNotForShop(sku: string, name: string): string | undefined {
  if (!/^\d{5}$/.test(sku)) return 'no shop SKU (5 digits)';               // Reybex's own articles: "vorlage" …
  if (sku.startsWith('9')) return 'zone 9: carcass, raw material or test';
  if (/^test\b/i.test(name)) return 'test article';
  return undefined;
}

/**
 * Finds the VAT class for Medusa. Reybex stores the rate in two fields, and both must say the same:
 *
 *   "U7"  and reduced      →  food_7         7 %
 *   "U19" and not reduced  →  standard_19   19 %
 *   anything else          →  undefined      the article is rejected, a person has to correct it
 */
function taxClassOf(article: ErpArticle): CatalogRecord['taxClass'] | undefined {
  const vatKey = article.vatKey?.code;
  if (vatKey === 'U7' && article.isVatKeyReduced) return 'food_7';
  if (vatKey === 'U19' && !article.isVatKeyReduced) return 'standard_19';
  return undefined;
}
