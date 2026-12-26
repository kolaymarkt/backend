import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkColumns, checkSkus, parseCsv, toNumber, toVatKey } from './csv-file.ts';

test('a line becomes an object with the column names', () => {
  assert.deepEqual(parseCsv('sku;brand\n20001;Egetürk\n20002;\n'), [
    { sku: '20001', brand: 'Egetürk' },
    { sku: '20002', brand: '' },
  ]);
});

test('semicolons, quotes and line breaks inside quotes belong to the text', () => {
  assert.deepEqual(parseCsv('sku;text\n1;"Salz; ""Pfeffer""\nWasser"'), [{ sku: '1', text: 'Salz; "Pfeffer"\nWasser' }]);
});

test('files from Windows work, and empty lines are ignored', () => {
  assert.deepEqual(parseCsv('sku;brand\r\n1;Gazi\r\n;\r\n'), [{ sku: '1', brand: 'Gazi' }]);
});

test('German numbers', () => {
  assert.equal(toNumber('20,69'), 20.69);
  assert.equal(toNumber('1.234,56'), 1234.56);
  assert.equal(toNumber('0'), 0);
  assert.equal(toNumber(''), undefined);
  assert.equal(toNumber('abc'), undefined);
});

test('only 7 and 19 are VAT rates', () => {
  assert.deepEqual(['7', '19', '16', ''].map(toVatKey), ['U7', 'U19', undefined, undefined]);
});

test('a renamed column stops the run', () => {
  assert.throws(() => checkColumns([{ sku: '1', marke: 'x' }], ['sku', 'brand']), /missing: brand - unknown: marke/);
});

test('a SKU that stands in the file twice stops the run', () => {
  checkSkus([{ sku: '20001' }, { sku: '20002' }]);
  assert.throws(() => checkSkus([{ sku: '20001' }, { sku: '20002' }, { sku: '20001 ' }]), /more than once in the CSV: 20001$/);
});
