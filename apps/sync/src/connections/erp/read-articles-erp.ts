import type { ArticleWithValues, ErpArticle, ErpAttributeValue } from '../../interfaces/erp.ts';
import type { ErpClient } from './erp-client.ts';
import { ROWS_PER_PAGE, readTableErp } from './read-table-erp.ts';

/**
 * Reads articles together with their label values.
 *
 *   await readArticlesErp(erp, ['20001'])   only these articles, 2 requests per article
 *   await readArticlesErp(erp)              the whole catalogue, about 100 requests
 *
 * @returns for each SKU a LIST of articles. Normally it contains exactly one. But Reybex allows
 *   two articles with the same SKU, and a SKU that doesn't exist gives an empty list.
 *   So whoever uses this has to check the length.
 */
export async function readArticlesErp(erp: ErpClient, skus?: string[]): Promise<Map<string, ArticleWithValues[]>> {
  if (skus) {
    // Promise.all starts all reads together and waits for all of them. The client keeps to the limit.
    return new Map(await Promise.all(skus.map(async sku => {
      const articles = await findArticlesErp(erp, sku);
      const articlesWithValues = await Promise.all(
        articles.map(async article => ({ article, labelValues: await readLabelValuesErp(erp, article.id) })));
      return [sku, articlesWithValues] as const;
    })));
  }

  const articles = await readTableErp<ErpArticle>(erp, 'material');
  const labelValues = await readTableErp<ErpAttributeValue>(erp, 'materialAttributeValue');
  // Two big tables are read once and then joined here. Much faster than asking for each article.
  const labelValuesByArticle = Map.groupBy(labelValues, labelValue => labelValue.material?.id);

  return Map.groupBy(
    articles.map(article => ({ article, labelValues: labelValuesByArticle.get(article.id) ?? [] })),
    ({ article }) => article.sku?.trim() || `(no SKU, id ${article.id})`,
  );
}

/** Finds the articles with this SKU, without label values. Deleted articles are not included. */
export async function findArticlesErp(erp: ErpClient, sku: string): Promise<ErpArticle[]> {
  return erp.get(`/domains/material?matCode=${encodeURIComponent(sku)}`);
}

/** Reads all label values of one article. */
export async function readLabelValuesErp(erp: ErpClient, articleId: number): Promise<ErpAttributeValue[]> {
  const labelValues = await erp.get<ErpAttributeValue[]>(
    `/domains/materialAttributeValue?material.id=${articleId}&sort=id&take=${ROWS_PER_PAGE}&skip=0`);

  // An article has about 20 values. 100 can only mean that Reybex ignored "material.id" in the
  // address and sent us the values of all articles. We must not continue with those.
  if (labelValues.length >= ROWS_PER_PAGE) {
    throw new Error(`article ${articleId}: ${labelValues.length} values, that can't be right`);
  }
  return labelValues;
}
