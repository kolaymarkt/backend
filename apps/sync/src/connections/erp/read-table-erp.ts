import type { ErpClient } from './erp-client.ts';

/** Reybex sends at most 100 rows per request. Asking for 101 is an error (WARNINGS #63). */
export const ROWS_PER_PAGE = 100;

/**
 * Reads a complete table from Reybex, for example all brands or all articles.
 *
 *   const brands = await readTableErp<ErpReference>(erp, 'brand');
 *
 * Reybex never says "there is more", it simply stops after 100 rows. So we ask for rows 1-100,
 * then 101-200, and so on, until a page isn't full. That was the last one.
 * Deleted entries are not included, Reybex leaves them out here.
 */
export async function readTableErp<Row>(erp: ErpClient, table: string): Promise<Row[]> {
  const allRows: Row[] = [];

  for (let rowsToSkip = 0; ; rowsToSkip += ROWS_PER_PAGE) {
    // `sort=id` keeps the order the same for all pages. Without it, rows could be missing or come twice.
    const page = await erp.get<Row[]>(`/domains/${table}?sort=id&take=${ROWS_PER_PAGE}&skip=${rowsToSkip}`);
    if (!Array.isArray(page)) throw new Error(`Reybex ${table}: unexpected answer ${JSON.stringify(page)}`);

    allRows.push(...page);
    if (page.length < ROWS_PER_PAGE) return allRows;
  }
}
