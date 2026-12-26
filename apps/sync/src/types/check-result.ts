import type { CatalogRecord } from './catalog-record.ts';

/**
 * What became of one Reybex article. There are exactly three possibilities, and `outcome` says which one.
 *
 *   const result = checkArticle(article, values, categories);
 *   if (result.outcome === 'ready') send(result.record);    // only here, `record` exists
 *   else console.log(result.reason);                         // only here, `reason` exists
 *
 * TypeScript knows this rule. If you use `record` without asking for `outcome` first, it shows an error.
 */
export type CheckResult =
  /**
   * The article can go to the shop. `record` is the finished product.
   * `missing` lists the translations that nobody has entered yet, for example ["name.tr"].
   */
  | { outcome: 'ready'; record: CatalogRecord; missing: string[] }
  /** The article must not be in the shop, for example a test article. That's normal, nobody has to do anything. */
  | { outcome: 'skipped'; reason: string }
  /**
   * The article should be in the shop, but something is wrong with it, for example it has no VAT rate.
   * A person has to correct it in Reybex.
   */
  | { outcome: 'rejected'; reason: string };
