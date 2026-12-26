import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ErpArticle, ErpAttributeValue, ErpCategory } from '../../../interfaces/erp.ts';
import { checkArticle, checkSku } from './check-article.ts';

const names = (german: string, turkish: string, english: string) => [
  { id: 1, language: 'de', name: german },
  { id: 2, language: 'tr', name: turkish },
  { id: 3, language: 'en', name: english },
];

const categories = new Map<number, ErpCategory>([
  [1, {
    id: 1, code: 'sausages-cold-cuts', sortOrder: 30, name: 'Sausages & Cold Cuts',
    translations: names('Wurst & Aufschnitt', 'Şarküteri', 'Sausages & Cold Cuts'),
  }],
  [2, {
    id: 2, code: 'sucuk', sortOrder: 10, name: 'Sucuk (Turkish Garlic Sausage)', parentMatGroup: { id: 1 },
    translations: names('Sucuk (Knoblauchwurst)', 'Sucuk', 'Sucuk (Turkish Garlic Sausage)'),
  }],
  [3, { id: 3, code: 'too-deep', parentMatGroup: { id: 2 }, translations: [] }],
]);

/** A correct article. Every test changes only what it wants to check. */
const sucuk: ErpArticle = {
  id: 99,
  sku: '20001',
  name: 'Efepasa Pasa Knoblauchwurst',
  isDelete: false,
  matStatus: { id: 1, code: 'aktiv' },
  salesPriceGross: 20.69,
  vatKey: { id: 1, code: 'U7' },
  isVatKeyReduced: true,
  matGroup: { id: 2 },
  brand: { id: 1, name: 'Efepaşa' },
  countryOrigin: { id: 216, code: 'TR' },
  gtin: '4017979050000',
  capacityUnit: 1000,
  basePriceUnit: { id: 1, code: 'GR' },
  translations: names('Efepasa Pasa Knoblauchwurst', 'Efepaşa Kangal Sucuk', 'Efepasa Pasa Garlic Sausage'),
};

/** Checks the article above, after changing some of its fields. */
const check = (changes: Partial<ErpArticle> = {}, values: ErpAttributeValue[] = []) =>
  checkArticle({ ...sucuk, ...changes }, values, categories);

/** The reason why an article is not in the shop, or "ready" if it is. */
const reasonFor = (changes: Partial<ErpArticle>) => {
  const result = check(changes);
  return result.outcome === 'ready' ? 'ready' : `${result.outcome}: ${result.reason}`;
};

test('a complete article', () => {
  const value = (attributeCode: string, content: Partial<ErpAttributeValue>): ErpAttributeValue =>
    ({ id: 1, attribute: { id: 1, attributeCode }, ...content });
  const option = (optionCode: string) => ({ attributeOption: { id: 1, optionCode } });

  const result = check({}, [
    value('LMIV_DE', { text: 'Rindfleisch, Salz' }),
    value('LMIV_TR', { text: 'Sığır eti, Tuz' }),
    value('LMIV_EN', { text: 'Beef, Salt' }),
    value('NUT_BASIS', option('100g')),
    value('NUT_ENERGY_KJ', { decimalValue: 1669 }),
    value('NUT_FAT', { decimalValue: 34.7 }),
    value('food_allergens', option('milk')),
    value('food_allergens', option('gluten')),
    value('food_traces', option('mustard')),
    value('food_allergens_checked', { numberValue: 0 }),
    value('LMIV_STORAGE_DE', { text: 'Kühl und trocken lagern' }),
    value('LMIV_STORAGE_TR', { text: 'Serin ve kuru yerde saklayın' }),
    value('FBO_HERSTELLER', { text: 'Efepasa GmbH' }),
  ]);

  // Through JSON, because that's how the record travels to Medusa: empty fields disappear.
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    outcome: 'ready',
    missing: [],
    record: {
      sku: '20001',
      name: { de: 'Efepasa Pasa Knoblauchwurst', tr: 'Efepaşa Kangal Sucuk', en: 'Efepasa Pasa Garlic Sausage' },
      categoryHandle: 'sucuk',
      categoryName: { de: 'Sucuk (Knoblauchwurst)', tr: 'Sucuk', en: 'Sucuk (Turkish Garlic Sausage)' },
      categorySort: 10,
      categoryParentHandle: 'sausages-cold-cuts',
      categoryParentName: { de: 'Wurst & Aufschnitt', tr: 'Şarküteri', en: 'Sausages & Cold Cuts' },
      categoryParentSort: 30,
      variants: [{
        sku: '20001', unit: '1 kg', price: '20.69', content: { amount: 1000, unit: 'g' }, ean: '4017979050000',
      }],
      taxClass: 'food_7',
      brand: 'Efepaşa',
      originCountry: 'TR',
      ingredients: { de: 'Rindfleisch, Salz', tr: 'Sığır eti, Tuz', en: 'Beef, Salt' },
      nutrition: { basis: '100g', energyKj: 1669, fat: 34.7 },
      manufacturer: 'Efepasa GmbH',
      storage: { de: 'Kühl und trocken lagern', tr: 'Serin ve kuru yerde saklayın' },
      allergens: ['milk', 'gluten'],
      mayContain: ['mustard'],
      allergensChecked: false,
      allergenNote: {
        de: 'Enthält Gluten und Milch. Kann Spuren von Senf enthalten.',
        tr: 'Gluten ve süt içerir. Eser miktarda hardal içerebilir.',
        en: 'Contains gluten and milk. May contain traces of mustard.',
      },
      active: true,
    },
  });
});

test('these articles never appear in the shop', () => {
  assert.match(reasonFor({ sku: 'vorlage' }), /^skipped: no shop SKU/);
  assert.match(reasonFor({ sku: 'TA118601' }), /^skipped: no shop SKU/);
  assert.match(reasonFor({ sku: '90005' }), /^skipped: zone 9/);
  assert.match(reasonFor({ name: 'TEST Steak' }), /^skipped: test article/);
});

test('a problem is named and never guessed away', () => {
  assert.match(reasonFor({ matGroup: null }), /^rejected: no category/);
  assert.match(reasonFor({ matGroup: { id: 3 } }), /^rejected: .*more than two levels/);
  assert.match(reasonFor({ isVatKeyReduced: false }), /^rejected: .*do not fit together/);
  assert.match(reasonFor({ capacityUnit: null }), /^rejected: no pack size/);
  assert.match(reasonFor({ basePriceUnit: null }), /^rejected: no pack size/);
});

test('an article that is not for sale is sent, but switched off', () => {
  const isActive = (changes: Partial<ErpArticle>) => {
    const result = check(changes);
    return result.outcome === 'ready' && result.record.active;
  };
  assert.equal(isActive({}), true);
  assert.equal(isActive({ isDelete: true }), false);
  assert.equal(isActive({ salesPriceGross: 0 }), false);
  assert.equal(isActive({ salesPriceGross: null }), false);
  assert.equal(isActive({ matStatus: { id: 2, code: 'gesperrt' } }), false);
});

test('a Turkish name equal to the German one counts as missing, an English one does not', () => {
  const result = check({ translations: names('Coca Cola', 'Coca Cola', 'Coca Cola') });
  assert.ok(result.outcome === 'ready');
  assert.deepEqual(result.record.name, { de: 'Coca Cola', tr: '', en: 'Coca Cola' });
  assert.deepEqual(result.missing, ['name.tr']);
});

test('a SKU needs exactly one article', () => {
  const existingArticle = { article: sucuk, labelValues: [] };
  assert.equal(checkSku([existingArticle], categories).outcome, 'ready');
  assert.deepEqual(checkSku([], categories), { outcome: 'rejected', reason: '0 live articles in Reybex' });
  assert.deepEqual(checkSku([existingArticle, existingArticle], categories), { outcome: 'rejected', reason: '2 live articles in Reybex' });
});
