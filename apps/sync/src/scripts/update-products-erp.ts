/**
 * Changes existing articles in Reybex to match the product CSV. Without --commit it only shows the changes.
 * Which columns it writes is set in csv-to-erp/columns.ts → COLUMNS_TO_UPDATE.
 *
 *   pnpm update-products-erp --sku 20001                show the changes for one article
 *   pnpm update-products-erp --sku 20001,20002          … or for several
 *   pnpm update-products-erp --sku 20001 --commit       write them
 *   pnpm update-products-erp --commit                   write the whole CSV
 */
import { parseArgs } from 'node:util';
import { connectErp } from '../connections/erp/erp-client.ts';
import { COLUMNS, COLUMNS_TO_UPDATE } from '../csv-to-erp/columns.ts';
import { DEFAULT_CSV, cell, readCsv } from '../csv-to-erp/csv-file.ts';
import { updateArticlesErp } from '../csv-to-erp/update-articles-erp.ts';

const { values: options } = parseArgs({
  options: {
    commit: { type: 'boolean', default: false },
    sku: { type: 'string' },
    csv: { type: 'string', default: DEFAULT_CSV },
  },
});

const allCsvRows = readCsv(options.csv);
const columns = COLUMNS.filter(column => COLUMNS_TO_UPDATE.includes(column.header));
for (const { header } of columns) {
  if (allCsvRows[0] && !(header in allCsvRows[0])) throw new Error(`the CSV has no column "${header}"`);
}

const skus = options.sku?.split(',').map(sku => sku.trim()).filter(Boolean);
const csvRows = skus ? allCsvRows.filter(csvRow => skus.includes(cell(csvRow, 'sku'))) : allCsvRows;
const skusNotInCsv = skus?.filter(sku => !csvRows.some(csvRow => cell(csvRow, 'sku') === sku)) ?? [];
if (skusNotInCsv.length > 0) throw new Error(`not in the CSV: ${skusNotInCsv.join(', ')}`);

console.log(`mode: ${options.commit ? 'COMMIT' : 'DRY RUN'}   rows: ${csvRows.length}   ` +
            `columns: ${columns.map(column => column.header).join(', ')}`);
await updateArticlesErp(connectErp({ canWrite: options.commit }), csvRows, columns, skus);
