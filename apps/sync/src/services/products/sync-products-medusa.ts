/**
 * PRODUCTS: brings the articles from Reybex into the shop.
 *
 * It works in three steps, and each step has its own file or folder:
 *
 *   1. get     get-from-erp.ts   gets articles, label values and categories from Reybex
 *   2. check   check/               checks each article and turns it into a product
 *   3. send    send-to-medusa.ts    sends the products to Medusa, 50 per request
 *
 * This file only connects the three steps. You can run it as often as you like: a product
 * that already exists is updated, never created twice.
 */
import type { MedusaClient } from '../../connections/medusa-client.ts';
import type { ErpClient } from '../../connections/erp/erp-client.ts';
import { reportProblem } from '../../reporting/report-problem.ts';
import type { CatalogRecord } from '../../types/catalog-record.ts';
import { checkSku } from './check/check-article.ts';
import { onePerCategory, sortForShop } from './check/shop-order.ts';
import { getFromErp } from './get-from-erp.ts';
import { sendToMedusa } from './send-to-medusa.ts';

/** Which products to send. If both fields are empty, the whole catalogue is sent. */
export interface ProductSelection {
  /** Only these SKUs, for example ["20001", "20002"]. */
  skus?: string[];
  /** Only the first product of each category. Useful for a quick look at the whole shop. */
  onePerCategory?: boolean;
}

/** What happened in one run. The start command prints it. */
export interface ProductSummary {
  /** The products that we sent to Medusa. */
  sent: CatalogRecord[];
  /** How many of them were new in the shop … */
  created: number;
  /** … and how many existed already. */
  updated: number;
  /** SKUs that must not be in the shop, for example test articles. That's normal. */
  notForShop: string[];
  /** How many products should be in the shop but have a problem. Each one was already reported. */
  leftOut: number;
  /** Names without a translation, for example "20001: name.en". What happens to them: see translate(). */
  untranslated: string[];
}

/**
 * Runs the whole service once: get, check, send.
 *
 *   await syncProductsMedusa(erp, medusa)                         everything
 *   await syncProductsMedusa(erp, medusa, { skus: ['20001'] })    one product
 *
 * A product with a problem is reported and left out, and the others go on. The whole run only stops
 * if Reybex or Medusa gives an error, or if an allergen code is unknown.
 */
export async function syncProductsMedusa(
  erp: ErpClient, medusa: MedusaClient, selection: ProductSelection = {},
): Promise<ProductSummary> {
  const readyProducts: CatalogRecord[] = [];
  const notForShop: string[] = [];
  const untranslated: string[] = [];
  let leftOut = 0;

  /** Counts and reports a product that we can't send. */
  const leaveOut = async (sku: string, message: string) => {
    leftOut++;
    await reportProblem({ service: 'products', reference: sku, message });
  };

  // 1. get
  const { articlesBySku, categories } = await getFromErp(erp, selection.skus);

  // 2. check: every article goes into exactly one of the lists above
  for (const [sku, articles] of articlesBySku) {
    const checkResult = checkSku(articles, categories);

    if (checkResult.outcome === 'ready') {
      readyProducts.push(checkResult.record);
      if (checkResult.missing.length > 0) untranslated.push(`${sku}: ${checkResult.missing.join(', ')}`);
    } else if (checkResult.outcome === 'skipped' && !selection.skus) {
      notForShop.push(sku);
    } else {
      // Two cases end here. "rejected": something is wrong with the article. And "skipped", if you
      // asked for exactly this SKU: then you want to know why it isn't sent.
      await leaveOut(sku, checkResult.reason);
    }
  }
  const sortedProducts = sortForShop(readyProducts);
  const productsToSend = selection.onePerCategory ? onePerCategory(sortedProducts) : sortedProducts;

  // 3. send
  const { created, updated, rejected } = await sendToMedusa(medusa, productsToSend);
  for (const { sku, reasons } of rejected) await leaveOut(sku, `Medusa refused it, ${reasons.join('; ')}`);

  return { sent: productsToSend, created, updated, notForShop, leftOut, untranslated };
}
