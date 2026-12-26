import type { ErpTranslation } from '../../../interfaces/erp.ts';
import type { Localized } from '../../../types/catalog-record.ts';

/**
 * Collects a name in German, Turkish and English.
 *
 *   translate(article.translations, 'Knoblauchwurst')
 *   → { de: 'Knoblauchwurst', tr: 'Sucuk', en: '' }        '' means: no translation yet
 *
 * What happens in Medusa if a product name is ''?
 *   Turkish missing   Medusa refuses the product. It isn't created, or stays as it was
 *   English missing   Medusa saves the product, but hides it from the shop (status "draft")
 * We never put the German name there instead (B32).
 *
 * One trap: Reybex copies the German name into the Turkish field by itself (WARNINGS #65). So a
 * Turkish name that equals the German one counts as missing. Reybex doesn't do that with English.
 * "Coca-Cola" in English was typed in by a person and counts (B35).
 */
export function translate(translations: ErpTranslation[] | null | undefined, germanName: string): Localized {
  const nameIn = (language: string) => translations?.find(translation => translation.language === language)?.name?.trim() ?? '';

  const finalGermanName = nameIn('de') || germanName;
  const turkishName = nameIn('tr');
  return { de: finalGermanName, tr: turkishName === finalGermanName ? '' : turkishName, en: nameIn('en') };
}

/**
 * Lists which translations are still missing, for example ["name.tr", "categoryName.en"].
 * The start command prints them, so that somebody can enter them in Reybex.
 */
export function missingTranslations(texts: Record<string, Localized | undefined>): string[] {
  return Object.entries(texts).flatMap(([field, text]) =>
    (['tr', 'en'] as const)
      .filter(language => text && !text[language])
      .map(language => `${field}.${language}`));
}
