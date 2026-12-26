import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

/**
 * THE RULE THAT KEEPS THE APP IN ORDER. sync has four layers. The list goes from the bottom to the top.
 * A file may only import from a layer below it, or from its own part.
 *
 *   scripts    →  services     allowed: a start command uses a service
 *   services   →  connections  allowed: a service uses the connection to Reybex
 *   connections → services     forbidden: the connection must not know what it is used for
 *   stock      →  orders       forbidden: services never use each other. So we can change one
 *                              without breaking another
 */
const LAYERS = [
  ['interfaces', 'types'],
  ['connections', 'reporting'],
  ['services', 'csv-to-erp'],
  ['runner', 'scripts'],
];

/** Says where a file belongs: "services/stock/sync-stock-medusa.ts" → layer 2, part "services/stock". Each service is its own part. */
function placeOf(file: string) {
  const [folder = '', subfolder] = file.split('/');
  return {
    layer: LAYERS.findIndex(folders => folders.includes(folder)),
    part: folder === 'services' ? `${folder}/${subfolder}` : folder,
  };
}

/** Is this import allowed? Interfaces and types describe the same data, so those two may use each other. */
function mayImport(from: string, to: string): boolean {
  const [own, other] = [placeOf(from), placeOf(to)];
  return other.layer < own.layer || other.part === own.part || own.layer === 0 && other.layer === 0;
}

test('imports only go down, and no service imports from another one', () => {
  const files = globSync('**/*.ts', { cwd: import.meta.dirname }).filter(file => file !== 'imports.test.ts');
  assert.ok(files.length > 0);

  // Reads every file as text and looks at each line like:  import … from './something.ts'
  for (const file of files) {
    const code = readFileSync(join(import.meta.dirname, file), 'utf8');
    for (const [, path = ''] of code.matchAll(/from '(\.[^']+)'/g)) {
      const imported = join(dirname(file), path);
      // The one exception: the contract (the shape of a product) belongs to the backend.
      const isContract = file === 'types/catalog-record.ts' && imported.startsWith('../../backend/');
      assert.ok(isContract || mayImport(file, imported), `${file} must not import ${imported}`);
    }
  }
});

test('the rule recognises a wrong import', () => {
  assert.equal(mayImport('services/orders/book-orders-erp.ts', 'services/stock/sync-stock-medusa.ts'), false);
  assert.equal(mayImport('connections/medusa-client.ts', 'services/products/sync-products-medusa.ts'), false);
  assert.equal(mayImport('services/products/get-from-erp.ts', 'connections/erp/erp-client.ts'), true);
});
