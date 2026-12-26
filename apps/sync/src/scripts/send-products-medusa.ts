/**
 * Sends products from Reybex to Medusa. Changes nothing in Reybex.
 *
 *   pnpm send-products-medusa --sku 10001                  one product
 *   pnpm send-products-medusa --sku 10001 --sku 70001      several products
 *   pnpm send-products-medusa --one-per-category           a quick look at the whole shop
 *   pnpm send-products-medusa --all                        everything
 *
 * The last two read the whole catalogue first, which takes about 40 seconds.
 * Medusa has to run on this Mac.
 */
import { parseArgs } from 'node:util';
import { connectMedusa } from '../connections/medusa-client.ts';
import { connectErp } from '../connections/erp/erp-client.ts';
import { syncProductsMedusa } from '../services/products/sync-products-medusa.ts';

const { values: options } = parseArgs({
  options: {
    sku: { type: 'string', multiple: true },
    'one-per-category': { type: 'boolean' },
    all: { type: 'boolean' },
  },
});
if (Object.keys(options).length !== 1) {
  throw new Error('say what to send: --sku 10001, --one-per-category or --all');
}
if (!options.sku) console.log('reading all articles from Reybex, about 40 s ...');

const summary = await syncProductsMedusa(connectErp({ canWrite: false }), connectMedusa(), {
  skus: options.sku,
  onePerCategory: options['one-per-category'],
});

if (options['one-per-category']) {
  for (const { categoryParentHandle, categoryHandle, sku, name } of summary.sent) {
    console.log(`  ${categoryParentHandle ?? '-'} / ${categoryHandle}: ${sku} ${name.de}`);
  }
}
for (const product of summary.untranslated) console.log(`  no translation for ${product}`);
if (summary.notForShop.length > 0) {
  console.log(`not for the shop ${summary.notForShop.length}: ${summary.notForShop.join(', ')}`);
}
console.log(`created ${summary.created}   updated ${summary.updated}   left out ${summary.leftOut}`);

if (summary.leftOut > 0) process.exitCode = 1;   // tells the terminal that not everything went well
