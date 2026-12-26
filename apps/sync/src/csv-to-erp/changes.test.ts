import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ArticleWithValues, ErpArticle, ErpAttributeValue } from '../interfaces/erp.ts';
import type { CsvRow } from '../types/csv-column.ts';
import type { ErpIds } from '../types/erp-ids.ts';
import { COLUMNS } from './columns.ts';
import { findChanges } from './changes.ts';

/** A tiny Reybex: only the names and ids that these tests need. */
const erpIds: ErpIds = {
  brand: new Map([['Gazi', 11], ['Eti', 12]]),
  unit: new Map([['GR', 21], ['ML', 22]]),
  vatKey: new Map([['U7', 31], ['U19', 32]]),
  attribute: new Map([['LMIV_DE', 41], ['NUT_FAT', 42], ['NUT_BASIS', 43], ['food_allergens', 44], ['food_traces', 45]]),
  attributeOption: new Map([['NUT_BASIS|100ml', 51], ['food_allergens|milk', 52], ['food_traces|celery', 53]]),
  matGroup: new Map(), materialType: new Map(), matStatus: new Map(), country: new Map(),
};

/** The article as Reybex has it. Each test compares it with another CSV line. */
const article: ErpArticle = {
  id: 1, sku: '20001', name: 'Käse', capacityUnit: 400, brand: { id: 11, name: 'Gazi' },
  vatKey: { id: 31, code: 'U7' }, isVatKeyReduced: true,
  translations: [{ id: 7, language: 'tr', name: 'Peynir' }],
};

/** A selected option on the label, for example option('food_allergens', 'milk'). */
const option = (attributeCode: string, optionCode: string): ErpAttributeValue =>
  ({ id: 9, attribute: { id: 0, attributeCode }, attributeOption: { id: 0, optionCode } });

/** Compares the article above with a CSV line and all columns. */
const compare = (csvRow: CsvRow, labelValues: ErpAttributeValue[] = []) => {
  const existingArticle: ArticleWithValues = { article, labelValues };
  return findChanges({ sku: '20001', ...csvRow }, existingArticle, erpIds, COLUMNS);
};

test('equal and empty cells change nothing', () => {
  assert.deepEqual(compare({ inhalt: '400', brand: 'Gazi', vat: '7', name_tr: 'Peynir', name_en: '' }), { changes: [], problems: [] });
});

test('all fields of the article travel in one request', () => {
  const { changes } = compare({ inhalt: '500', brand: 'Eti', vat: '19' });
  assert.equal(changes.length, 1);
  assert.deepEqual(changes[0]!.body, {
    id: 1, brand: { id: 12 }, capacityUnit: 500, vatKey: { id: 32 }, isVatKeyReduced: false,
  });
  assert.equal(changes[0]!.oldValue, 'brand Gazi, inhalt 400, vat U7 (reduced: true)');
});

test('the article comes before a new name, because Reybex overwrites the name', () => {
  assert.deepEqual(compare({ name_tr: 'Beyaz Peynir', inhalt: '500' }).changes.map(change => change.column), ['article', 'name_tr']);
});

test('an existing value is changed by its id, a missing one is created', () => {
  const fat: ErpAttributeValue = { id: 8, attribute: { id: 42, attributeCode: 'NUT_FAT' }, decimalValue: 3 };
  assert.deepEqual(compare({ fat_g: '3,5' }, [fat]).changes[0]!.body,
    { id: 8, material: { id: 1 }, attribute: { id: 42 }, decimalValue: 3.5 });
  assert.deepEqual(compare({ nut_basis: '100ml' }).changes[0]!.body,
    { id: undefined, material: { id: 1 }, attribute: { id: 43 }, attributeOption: { id: 51 } });
});

test('allergens are added, but never removed', () => {
  assert.equal(compare({ alg_milk: '1' }).changes[0]!.newValue, 'milk');
  assert.deepEqual(compare({ alg_milk: '1' }, [option('food_allergens', 'milk')]), { changes: [], problems: [] });
  assert.deepEqual(compare({ alg_milk: '' }, [option('food_allergens', 'milk')]), {
    changes: [], problems: ['alg_milk: Reybex has milk, the CSV does not - not removed'],
  });
});

test('traces: missing ones are added, extra ones are reported, an empty cell says nothing', () => {
  const { changes, problems } = compare({ traces: 'celery' }, [option('food_traces', 'nuts')]);
  assert.deepEqual(changes.map(change => change.newValue), ['celery']);
  assert.deepEqual(problems, ['traces: Reybex has nuts, the CSV does not - not removed']);
  assert.deepEqual(compare({ traces: '' }, [option('food_traces', 'nuts')]), { changes: [], problems: [] });
});

test('what we do not understand is reported, not written', () => {
  assert.deepEqual(compare({ vat: '16', brand: 'Unknown', price_eur: 'abc', fat_g: '<0,5', traces: 'shrimp' }), {
    changes: [],
    problems: [
      'brand: Reybex has no brand "Unknown" - not written',
      'price_eur: "abc" is not a number - not written',
      'vat: "16" is not 7 or 19 - not written',
      'fat_g: "<0,5" is not a number - not written',
      'traces: Reybex has no option "shrimp" - not written',
    ],
  });
  const text: ErpAttributeValue = { id: 8, attribute: { id: 41, attributeCode: 'LMIV_DE' }, text: 'Milch' };
  assert.deepEqual(compare({ ingredients_de: 'Salz' }, [text, text]).problems, ['ingredients_de: 2 values for LMIV_DE - not touched']);
});

test("a Turkish name that is only Reybex's copy of the German one counts as empty", () => {
  const translations = [{ id: 6, language: 'de', name: 'Käse' }, { id: 7, language: 'tr', name: 'Käse' }];
  const existingArticle: ArticleWithValues = { article: { ...article, translations }, labelValues: [] };
  const [change] = findChanges({ name_tr: 'Beyaz Peynir' }, existingArticle, erpIds, COLUMNS).changes;
  assert.equal(change!.oldValue, undefined);
  assert.equal(change!.body.id, 7);   // the copy is replaced, no second name is added
});
