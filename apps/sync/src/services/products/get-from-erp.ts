import type { ErpClient } from '../../connections/erp/erp-client.ts';
import { readArticlesErp } from '../../connections/erp/read-articles-erp.ts';
import { readTableErp } from '../../connections/erp/read-table-erp.ts';
import type { ErpCategory } from '../../interfaces/erp.ts';

/**
 * Step 1 of the products service: gets everything from Reybex that we need.
 *
 * @param skus only these articles. Without it, the whole catalogue
 * @returns `articlesBySku`: the articles with their label values, for each SKU
 *   `categories`: all categories, to be found by their id. An article only contains the id
 */
export async function getFromErp(erp: ErpClient, skus?: string[]) {
  const categories = await readTableErp<ErpCategory>(erp, 'matGroup');

  return {
    categories: new Map(categories.map(category => [category.id, category])),
    articlesBySku: await readArticlesErp(erp, skus),
  };
}
