import type { ErpClient } from '../connections/erp/erp-client.ts';
import { readArticlesErp } from '../connections/erp/read-articles-erp.ts';
import type { Differences } from '../interfaces/csv-to-erp.ts';
import type { ArticleWithValues } from '../interfaces/erp.ts';
import type { CsvColumn, CsvRow } from '../types/csv-column.ts';
import type { ErpIds } from '../types/erp-ids.ts';
import { findChanges, sendChangeErp, shorten } from './changes.ts';
import { COLUMNS } from './columns.ts';
import { compareFields } from './compare-article.ts';
import { cell } from './csv-file.ts';
import { findId, readErpIds } from './erp-ids.ts';

/** Without these, we don't create an article. */
const REQUIRED_COLUMNS = ['sku', 'name_de', 'category_handle', 'vat'];

/** In these departments, nothing is food. Their articles get the type "Handelsware" instead of "Lebensmittel". */
const NON_FOOD_DEPARTMENTS = ['household-cleaning'];

/** Names and label. They are added after the article exists, because they need its id. */
const NAME_AND_LABEL_COLUMNS: CsvColumn[] = COLUMNS.filter(column => column.kind === 'name' || 'attribute' in column);

/**
 * IMPORT: creates the articles from the CSV that don't exist in Reybex yet.
 *
 * An article that exists is never changed. Only names and label values that are missing are
 * added. So if a run is interrupted, just start it again: it continues where it stopped.
 * To change existing articles, use updateArticlesErp().
 *
 * @param verbose also prints the complete request for each new article
 */
export async function importArticlesErp(erp: ErpClient, csvRows: CsvRow[], verbose: boolean): Promise<void> {
  console.log('reading all articles from Reybex, about 40 s ...');
  const erpIds = await readErpIds(erp);
  const articlesBySku = await readArticlesErp(erp);
  let linesWithProblems = 0;

  for (const csvRow of csvRows) {
    const sku = cell(csvRow, 'sku');
    const problems = await importRow(erp, csvRow, articlesBySku.get(sku) ?? [], erpIds, verbose);
    for (const problem of problems) console.log(`  ! ${sku} ${problem}`);
    if (problems.length > 0) linesWithProblems++;
  }

  console.log(`\n${csvRows.length} lines of the CSV   with problems ${linesWithProblems}`);
  if (!erp.canWrite) console.log('DRY RUN - nothing was sent.');
}

/**
 * Imports one line of the CSV: create the article if it's new, then add what is missing.
 *
 * @param existingArticles the articles that Reybex has for this SKU. An empty list means: it's new
 * @returns everything that a person has to look at. Empty if all went well
 */
async function importRow(
  erp: ErpClient, csvRow: CsvRow, existingArticles: ArticleWithValues[], erpIds: ErpIds, verbose: boolean,
): Promise<string[]> {
  const sku = cell(csvRow, 'sku');
  /** Reads this article again after we have changed it. */
  const readArticleAgain = async () => (await readArticlesErp(erp, [sku])).get(sku)!;

  const articleExists = existingArticles.length > 0;
  if (!articleExists) {
    const { request, problems } = buildNewArticle(csvRow, erpIds);
    if (problems.length > 0) return [...problems, 'the article was not created'];

    console.log(`  ${sku} new article: ${cell(csvRow, 'name_de')}`);
    if (verbose) console.log(JSON.stringify(request, null, 1));
    await erp.post('/material', request);
    if (!erp.canWrite) return [];   // a dry run ends here, because there is no article to compare with
    existingArticles = await readArticleAgain();
  }

  const differences = compareNamesAndLabel(csvRow, existingArticles, erpIds);
  const missingValues = differences.changes.filter(change => change.oldValue === undefined);
  if (missingValues.length > 0) console.log(`  ${sku} adding ${missingValues.length} names and label values`);
  for (const change of missingValues) await sendChangeErp(erp, change);

  // Compare once more. What still differs was not saved, or it was different from the beginning.
  // In a dry run nothing was saved, so we only report what the real run would not touch.
  const remainingDifferences = erp.canWrite && missingValues.length > 0
    ? compareNamesAndLabel(csvRow, await readArticleAgain(), erpIds)
    : differences;
  const stillDifferent = remainingDifferences.changes.filter(change => erp.canWrite || change.oldValue !== undefined);
  return [
    ...remainingDifferences.problems,
    ...stillDifferent.map(({ column, oldValue, newValue }) =>
      `${column}: Reybex has ${shorten(oldValue)}, the CSV has ${shorten(newValue)}`),
  ];
}

/**
 * Builds the request that creates an article.
 * If something is wrong with the CSV line, `problems` says what, and the article must not be created.
 */
function buildNewArticle(csvRow: CsvRow, erpIds: ErpIds): { request: Record<string, unknown>; problems: string[] } {
  // Compared with an empty article, every filled cell is a difference. So we get all fields.
  const { fields, problems } = compareFields(csvRow, {}, erpIds, COLUMNS);
  for (const header of REQUIRED_COLUMNS) {
    if (cell(csvRow, header) === '') problems.push(`${header} is empty`);
  }

  const isFood = !NON_FOOD_DEPARTMENTS.includes(cell(csvRow, 'department_handle'));
  const request = {
    matCode: cell(csvRow, 'sku'),
    sku: cell(csvRow, 'sku'),
    ...fields,
    materialType: { id: findId(erpIds, 'materialType', isFood ? 'Lebensmittel' : 'Handelsware') },
    matStatus: { id: findId(erpIds, 'matStatus', 'aktiv') },

    // Dry goods are counted in pieces ("ST") and need no lot number and no expiry date.
    // Meat will need both, that comes with the meat steps.
    warehouseUnit: { id: findId(erpIds, 'unit', 'ST') },
    isStocked: true,
    isLotEnabled: false,
    isShelfLife: false,
    priceUnit: 1.0,
    minOrderQuantity: 1.0,
  };
  return { request, problems };
}

/** Compares the names and the label of one article with its CSV line. */
function compareNamesAndLabel(csvRow: CsvRow, existingArticles: ArticleWithValues[], erpIds: ErpIds): Differences {
  if (existingArticles.length !== 1) {
    return { changes: [], problems: [`${existingArticles.length} live articles in Reybex - not touched`] };
  }

  const { article, labelValues } = existingArticles[0]!;
  const differences = findChanges(csvRow, existingArticles[0]!, erpIds, NAME_AND_LABEL_COLUMNS);

  // Not in the CSV: every article starts with "nobody has read the pack yet" (0). A person sets it to 1
  // in Reybex after reading the real pack. Only then may the shop say "contains no allergens".
  if (!labelValues.some(value => value.attribute?.attributeCode === 'food_allergens_checked')) {
    differences.changes.push({
      column: 'food_allergens_checked', oldValue: undefined, newValue: 0,
      path: '/domains/materialAttributeValue',
      body: {
        material: { id: article.id },
        attribute: { id: findId(erpIds, 'attribute', 'food_allergens_checked') },
        numberValue: 0,
      },
    });
  }
  return differences;
}
