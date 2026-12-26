import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { ErpClient } from '../connections/erp/erp-client.ts';
import type { CsvRow } from '../types/csv-column.ts';
import { importArticlesErp } from './import-articles-erp.ts';

const LINE: CsvRow = { sku: '20001', name_de: 'Käse', name_tr: 'Peynir', category_handle: 'cheese', vat: '7', fat_g: '3,5' };

/**
 * Runs the import against a tiny Reybex in memory and returns all requests that wanted to write something.
 * Like the real one, it copies the German name into the Turkish one when an article is created.
 */
async function runImport(t: TestContext, csvRows: CsvRow[], options: { canWrite: boolean; articles?: object[] }) {
  const tables: Record<string, any[]> = {
    material: options.articles ?? [],
    materialAttributeValue: [],
    matGroup: [{ id: 1, code: 'cheese' }],
    vatKey: [{ id: 2, code: 'U7' }],
    unit: [{ id: 3, code: 'ST' }],
    matStatus: [{ id: 4, code: 'aktiv' }],
    materialType: [{ id: 5, name: 'Lebensmittel' }],
    attribute: [{ id: 6, attributeCode: 'NUT_FAT' }, { id: 7, attributeCode: 'food_allergens_checked' }],
    attributeOption: [], country: [], brand: [],
  };
  const written: { table: string; body: any }[] = [];

  t.mock.method(console, 'log', () => {});   // the import prints a lot, and we don't need it here
  t.mock.method(globalThis, 'fetch', async (address: string, request: RequestInit) => {
    const { pathname, searchParams } = new URL(address);
    const table = pathname.split('/').at(-1)!;
    if (request.method === 'GET') {
      const sku = searchParams.get('matCode');
      return Response.json(tables[table]!.filter(row => !sku || row.sku === sku));
    }

    const body = JSON.parse(request.body as string);
    written.push({ table, body });
    if (table === 'material') {
      const translations = [{ id: 11, language: 'de', name: body.name }, { id: 12, language: 'tr', name: body.name }];
      tables.material!.push({ id: 10, ...body, translations });
    } else if (table === 'materialTranslation') {
      tables.material![0].translations.find((entry: any) => entry.id === body.id).name = body.name;
    } else {
      const attribute = tables.attribute!.find(entry => entry.id === body.attribute.id);
      tables[table]!.push({ id: 20 + written.length, ...body, attribute });
    }
    return Response.json({ id: 10 });
  });

  await importArticlesErp(new ErpClient('password', options.canWrite), csvRows, false);
  return written;
}

test('a new article: first the article, then the names and the label', async t => {
  const written = await runImport(t, [LINE], { canWrite: true });
  assert.deepEqual(written.map(({ table }) => table),
    ['material', 'materialTranslation', 'materialAttributeValue', 'materialAttributeValue']);
  assert.equal(written[1]!.body.id, 12);   // replaces the copy of the German name
  assert.equal(written[2]!.body.decimalValue, 3.5);
  assert.equal(written[3]!.body.numberValue, 0);   // "nobody has read the pack yet"
});

test('an existing name is never overwritten', async t => {
  const translations = [{ id: 11, language: 'de', name: 'Käse' }, { id: 12, language: 'tr', name: 'Beyaz Peynir' }];
  const written = await runImport(t, [LINE], { canWrite: true, articles: [{ id: 10, sku: '20001', name: 'Käse', translations }] });
  assert.ok(written.every(({ table }) => table === 'materialAttributeValue'));
});

test('a line with a mistake creates nothing', async t => {
  assert.deepEqual(await runImport(t, [{ ...LINE, vat: '16' }], { canWrite: true }), []);
  assert.deepEqual(await runImport(t, [{ ...LINE, category_handle: '' }], { canWrite: true }), []);
});

test('a dry run writes nothing', async t => {
  assert.deepEqual(await runImport(t, [LINE], { canWrite: false }), []);
});
