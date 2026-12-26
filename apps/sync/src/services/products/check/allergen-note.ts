import type { Allergen, Language, Localized } from '../../../types/catalog-record.ts';

/**
 * The words for the 14 allergens that the law names, in the order of the law (LMIV Annex II).
 *
 * `deTraces` is the German form after "Kann Spuren von …": "Eier", but "Spuren von Eiern".
 * Turkish and English don't need a second form.
 */
const WORDS: Record<Allergen, Localized & { deTraces: string }> = {
  gluten:      { de: 'Gluten',         deTraces: 'Gluten',          tr: 'gluten',                 en: 'gluten' },
  crustaceans: { de: 'Krebstiere',     deTraces: 'Krebstieren',     tr: 'kabuklu deniz ürünleri', en: 'crustaceans' },
  egg:         { de: 'Eier',           deTraces: 'Eiern',           tr: 'yumurta',                en: 'eggs' },
  fish:        { de: 'Fisch',          deTraces: 'Fisch',           tr: 'balık',                  en: 'fish' },
  peanut:      { de: 'Erdnüsse',       deTraces: 'Erdnüssen',       tr: 'yer fıstığı',            en: 'peanuts' },
  soy:         { de: 'Soja',           deTraces: 'Soja',            tr: 'soya',                   en: 'soy' },
  milk:        { de: 'Milch',          deTraces: 'Milch',           tr: 'süt',                    en: 'milk' },
  nuts:        { de: 'Schalenfrüchte', deTraces: 'Schalenfrüchten', tr: 'sert kabuklu yemişler',  en: 'tree nuts' },
  celery:      { de: 'Sellerie',       deTraces: 'Sellerie',        tr: 'kereviz',                en: 'celery' },
  mustard:     { de: 'Senf',           deTraces: 'Senf',            tr: 'hardal',                 en: 'mustard' },
  sesame:      { de: 'Sesam',          deTraces: 'Sesam',           tr: 'susam',                  en: 'sesame' },
  sulphites:   { de: 'Sulfite',        deTraces: 'Sulfiten',        tr: 'sülfitler',              en: 'sulphites' },
  lupin:       { de: 'Lupinen',        deTraces: 'Lupinen',         tr: 'acı bakla',              en: 'lupin' },
  molluscs:    { de: 'Weichtiere',     deTraces: 'Weichtieren',     tr: 'yumuşakçalar',           en: 'molluscs' },
};

/** The 14 codes in the order of the table above: ['gluten', 'crustaceans', 'egg', …] */
const LEGAL_ORDER = Object.keys(WORDS) as Allergen[];

/**
 * Writes a list like a person would: ['Gluten', 'Eier', 'Milch'] → "Gluten, Eier und Milch".
 *
 * Intl.ListFormat is built into JavaScript. It knows the word for "and" in every language, and
 * where the commas go. 'en-GB' means British English, which has no comma before "and".
 */
const LISTS: Record<Language, Intl.ListFormat> = {
  de: new Intl.ListFormat('de', { type: 'conjunction' }),
  tr: new Intl.ListFormat('tr', { type: 'conjunction' }),
  en: new Intl.ListFormat('en-GB', { type: 'conjunction' }),
};

/** What we need to know for the sentence. */
interface AllergenInput {
  /** What the product contains, for example ["milk", "gluten"]. */
  allergens: readonly string[];
  /** What it may contain in tiny amounts ("traces"), for example ["nuts"]. */
  mayContain: readonly string[];
  /** true if a person has read the real pack. */
  allergensChecked: boolean;
}

/**
 * Writes the allergen sentence that the customer reads, in all three languages:
 *
 *   contains crustaceans and gluten, may contain nuts
 *     →  de  "Enthält Gluten und Krebstiere. Kann Spuren von Schalenfrüchten enthalten."
 *        tr  "Gluten ve kabuklu deniz ürünleri içerir. Eser miktarda sert kabuklu yemişler içerebilir."
 *        en  "Contains gluten and crustaceans. May contain traces of tree nuts."
 *
 * @returns undefined if we know nothing. The app must then stay silent and never say
 *   "no allergens", because that could be dangerous
 *
 * The sentence is written here and not in the app. So it exists only once (decision B33).
 */
export function allergenNote({ allergens, mayContain, allergensChecked }: AllergenInput): Localized | undefined {
  const containedAllergens = inLegalOrder(allergens);
  // What is certainly in the product doesn't have to be mentioned as a trace again.
  const possibleTraces = inLegalOrder(mayContain).filter(allergen => !containedAllergens.includes(allergen));
  const sentences: Localized[] = [];

  // First sentence: what the product contains. In Turkish, the list comes first, so it needs a capital letter.
  if (containedAllergens.length > 0) {
    const listIn = (language: Language) => LISTS[language].format(containedAllergens.map(allergen => WORDS[allergen][language]));
    sentences.push({
      de: `Enthält ${listIn('de')}.`,
      tr: `${startWithCapital(listIn('tr'))} içerir.`,
      en: `Contains ${listIn('en')}.`,
    });
  }

  // Second sentence: what it may contain. German uses the second word form here ("deTraces").
  if (possibleTraces.length > 0) {
    const listIn = (language: Language, form: Language | 'deTraces' = language) =>
      LISTS[language].format(possibleTraces.map(allergen => WORDS[allergen][form]));
    sentences.push({
      de: `Kann Spuren von ${listIn('de', 'deTraces')} enthalten.`,
      tr: `Eser miktarda ${listIn('tr')} içerebilir.`,
      en: `May contain traces of ${listIn('en')}.`,
    });
  }

  // Nothing in both lists. That only means "no allergens" if a person has read the pack (B31).
  if (sentences.length === 0 && allergensChecked) {
    sentences.push({ de: 'Keine Allergene enthalten.', tr: 'Alerjen içermez.', en: 'Contains no allergens.' });
  }

  if (sentences.length === 0) return undefined;
  const joinIn = (language: Language) => sentences.map(sentence => sentence[language]).join(' ');
  return { de: joinIn('de'), tr: joinIn('tr'), en: joinIn('en') };
}

/**
 * Sorts the codes in the order of the law and removes duplicates.
 *
 * If there is a code that we don't know, the whole run stops with an error. That's on purpose:
 * an allergen must never disappear without anybody noticing.
 */
function inLegalOrder(allergenCodes: readonly string[]): Allergen[] {
  const unknownCodes = allergenCodes.filter(code => !Object.hasOwn(WORDS, code));
  if (unknownCodes.length > 0) throw new Error(`unknown allergen code: ${unknownCodes.join(', ')}`);

  return LEGAL_ORDER.filter(allergen => allergenCodes.includes(allergen));
}

/** Makes the first letter a capital. Turkish has its own rule: "i" becomes "İ", not "I". */
const startWithCapital = (text: string) => text.charAt(0).toLocaleUpperCase('tr') + text.slice(1);
