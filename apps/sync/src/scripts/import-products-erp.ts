/**
 * Creates new articles in Reybex from the product CSV. Existing articles are not changed.
 * Without --commit it only shows what it would do.
 *
 *   pnpm import-products-erp --limit 1 -v               show the request for the first line
 *   pnpm import-products-erp --commit                   create everything that is missing
 *   pnpm import-products-erp --csv /path/to/other.csv   another file
 */
import { parseArgs } from 'node:util';
import { connectErp } from '../connections/erp/erp-client.ts';
import { COLUMNS } from '../csv-to-erp/columns.ts';
import { DEFAULT_CSV, checkColumns, readCsv } from '../csv-to-erp/csv-file.ts';
import { importArticlesErp } from '../csv-to-erp/import-articles-erp.ts';

const { values: options } = parseArgs({
  options: {
    commit: { type: 'boolean', default: false },
    limit: { type: 'string' },
    csv: { type: 'string', default: DEFAULT_CSV },
    verbose: { type: 'boolean', short: 'v', default: false },
  },
});

const allCsvRows = readCsv(options.csv);
checkColumns(allCsvRows, [...new Set(COLUMNS.map(column => column.header))]);   // a Set, because name_de is in the list twice
const csvRows = allCsvRows.slice(0, Number(options.limit) || undefined);        // no limit means: all lines

console.log(`mode: ${options.commit ? 'COMMIT' : 'DRY RUN'}   rows: ${csvRows.length}`);
await importArticlesErp(connectErp({ canWrite: options.commit }), csvRows, options.verbose);
