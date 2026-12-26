/**
 * Shows what sync would make of the articles in Reybex. It sends nothing, and Medusa doesn't have to run.
 *
 *   pnpm show-record-medusa --sku 20001      the complete product, exactly as Medusa would get it
 *   pnpm show-record-medusa                  an overview of the whole catalogue: how many, and what is missing
 */
import { parseArgs } from 'node:util';
import { connectErp } from '../connections/erp/erp-client.ts';
import { checkSku } from '../services/products/check/check-article.ts';
import { getFromErp } from '../services/products/get-from-erp.ts';

const { values: options } = parseArgs({ options: { sku: { type: 'string' } } });
const { articlesBySku, categories } = await getFromErp(
  connectErp({ canWrite: false }), options.sku ? [options.sku] : undefined);

if (options.sku) {
  console.log(JSON.stringify(checkSku(articlesBySku.get(options.sku)!, categories), null, 2));
} else {
  showOverview();
}

/**
 * Prints one line per result and per optional field: how many products, and a few SKUs as examples.
 *
 *     542 ready                      10001 20001 20002 …
 *     487   with nutrition           20001 20002 20003 …
 */
function showOverview(): void {
  /** Not every product has these, so we count how many do. */
  const optionalFields = [
    'ingredients', 'nutrition', 'manufacturer', 'originCountry', 'storage', 'notes', 'mayContain', 'allergenNote',
  ] as const;
  /** For each printed line: the SKUs that belong to it. */
  const skusByLine = new Map<string, string[]>();
  const addToLine = (line: string, sku: string) => skusByLine.set(line, [...(skusByLine.get(line) ?? []), sku]);

  for (const [sku, articles] of articlesBySku) {
    const checkResult = checkSku(articles, categories);
    if (checkResult.outcome !== 'ready') {
      addToLine(`${checkResult.outcome}: ${checkResult.reason}`, sku);
      continue;
    }

    const { record, missing } = checkResult;
    addToLine(record.active ? 'ready' : 'ready, but not for sale', sku);
    for (const text of missing) addToLine(`  no translation: ${text}`, sku);
    for (const field of optionalFields) {
      if (record[field] !== undefined) addToLine(`  with ${field}`, sku);
    }
  }

  console.log(`${articlesBySku.size} SKUs in Reybex`);
  // trim() ignores the two spaces at the beginning of some lines, so everything is sorted by its first word.
  const lines = [...skusByLine].sort(([lineA], [lineB]) => lineA.trim().localeCompare(lineB.trim()));
  for (const [line, skus] of lines) {
    console.log(String(skus.length).padStart(5), line.padEnd(44), skus.slice(0, 6).join(' '));
  }
}
