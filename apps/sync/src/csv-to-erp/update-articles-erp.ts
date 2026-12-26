import type { ErpClient } from '../connections/erp/erp-client.ts';
import { findArticlesErp, readArticlesErp } from '../connections/erp/read-articles-erp.ts';
import type { ArticleWithValues, ErpArticle } from '../interfaces/erp.ts';
import type { CsvColumn, CsvRow } from '../types/csv-column.ts';
import type { ErpIds } from '../types/erp-ids.ts';
import { findChanges, sendChangeErp, shorten } from './changes.ts';
import { cell } from './csv-file.ts';
import { readErpIds } from './erp-ids.ts';

/**
 * UPDATE: changes existing articles so that they match the CSV. A missing value is added, a
 * different one is overwritten. It never creates or deletes an article, and never empties a field.
 *
 * @param columns only these columns are compared and written (COLUMNS_TO_UPDATE)
 * @param skus only these articles. Without it, the whole catalogue is read at once, which is
 *   faster than asking for each article
 */
export async function updateArticlesErp(
  erp: ErpClient, csvRows: CsvRow[], columns: readonly CsvColumn[], skus?: string[],
): Promise<void> {
  const erpIds = await readErpIds(erp);
  const articlesBefore = await readArticlesErp(erp, skus);
  const counts = { written: 0, blocked: 0, unchanged: 0, problems: 0 };

  for (const csvRow of csvRows) {
    const sku = cell(csvRow, 'sku');
    const existingArticles = articlesBefore.get(sku) ?? [];
    if (existingArticles.length !== 1) {
      console.log(`  ! ${sku} ${existingArticles.length} live articles in Reybex - not touched`);
      counts.problems++;
      continue;
    }

    const { changes, problems } = findChanges(csvRow, existingArticles[0]!, erpIds, columns);
    for (const problem of problems) console.log(`  ! ${sku} ${problem}`);
    counts.problems += problems.length;

    if (changes.length > 0) console.log(`  ${sku} ${existingArticles[0]!.article.name}`);
    else counts.unchanged++;

    for (const change of changes) {
      const isSent = await sendChangeErp(erp, change);
      if (isSent) counts.written++;
      else counts.blocked++;
      if (erp.canWrite && change.column === 'article') await restoreNames(erp, existingArticles[0]!.article);
    }
  }

  console.log(`\nvalues ${erp.canWrite ? 'written' : 'to write'} ${counts.written}   blocked ${counts.blocked}   |   ` +
              `articles already right ${counts.unchanged}   problems ${counts.problems}`);

  if (erp.canWrite) checkAfterWriting(articlesBefore, await readArticlesErp(erp, skus), csvRows, erpIds, columns);
  else console.log('DRY RUN - nothing was sent.');
}

/**
 * Repairs a mistake that Reybex makes. Whenever we change an article, Reybex overwrites the
 * Turkish name with the German one, because our API user is set to Turkish (WARNINGS #67).
 * So after each change we read the names again and put back every name that is different now.
 *
 * @param articleBefore the article as it was before the change, with the correct names
 */
async function restoreNames(erp: ErpClient, articleBefore: ErpArticle): Promise<void> {
  const [articleNow] = await findArticlesErp(erp, articleBefore.sku!);

  for (const { id, language, name } of articleBefore.translations ?? []) {
    const currentTranslation = articleNow?.translations?.find(translation => translation.id === id);
    if (currentTranslation?.name === name) continue;
    if (!name) {
      // Reybex wrote a name where there was none. We can't put back "nothing", so a person has to look.
      console.log(`      ! ${language} name changed and there was none before - check ${articleBefore.sku}`);
      continue;
    }
    await erp.post('/domains/materialTranslation', { id, material: { id: articleBefore.id }, language, name });
    console.log(`      (${language} name restored: ${name})`);
  }
}

/**
 * The last check after writing. `articlesAfter` was read again from Reybex, so what still differs from
 * the CSV was not saved. It also makes sure that no name was lost.
 */
function checkAfterWriting(
  articlesBefore: Map<string, ArticleWithValues[]>, articlesAfter: Map<string, ArticleWithValues[]>,
  csvRows: CsvRow[], erpIds: ErpIds, columns: readonly CsvColumn[],
): void {
  const namesWereUpdated = columns.some(column => column.kind === 'name');
  const mistakes: string[] = [];

  for (const csvRow of csvRows) {
    const sku = cell(csvRow, 'sku');
    const [oldVersion] = articlesBefore.get(sku) ?? [];
    const [newVersion] = articlesAfter.get(sku) ?? [];
    if (!oldVersion || !newVersion) continue;

    for (const change of findChanges(csvRow, newVersion, erpIds, columns).changes) {
      mistakes.push(`${sku} ${change.column} still differs: ${shorten(change.oldValue)}`);
    }
    if (namesWereUpdated) continue;
    for (const { id, language, name } of oldVersion.article.translations ?? []) {
      const currentTranslation = newVersion.article.translations?.find(translation => translation.id === id);
      if (currentTranslation?.name !== name) {
        mistakes.push(`${sku} ${language} name was "${name}", is now "${currentTranslation?.name}"`);
      }
    }
  }

  for (const mistake of mistakes) console.log(`  ! ${mistake}`);
  console.log(mistakes.length > 0
    ? `CHECK: ${mistakes.length} values still differ from the CSV`
    : 'CHECK: Reybex now equals the CSV in all these columns');
}
