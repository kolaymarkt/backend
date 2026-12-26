import type { ErpClient } from '../connections/erp/erp-client.ts';
import type { Change, Differences } from '../interfaces/csv-to-erp.ts';
import type { ArticleWithValues } from '../interfaces/erp.ts';
import type { CsvColumn, CsvRow } from '../types/csv-column.ts';
import type { ErpIds } from '../types/erp-ids.ts';
import { compareFields, compareName } from './compare-article.ts';
import { compareLabel } from './compare-label.ts';

/**
 * Compares one article in Reybex with its line in the CSV. The import and the update both use it:
 *
 *   update   sends all changes
 *   import   sends only the changes where Reybex has nothing yet (`oldValue` is undefined)
 *
 * It only compares. Nothing is sent here.
 *
 * @param columns only these columns are compared
 */
export function findChanges(
  csvRow: CsvRow, existingArticle: ArticleWithValues, erpIds: ErpIds, columns: readonly CsvColumn[],
): Differences {
  const { fields, oldValues, newValues, problems } = compareFields(csvRow, existingArticle.article, erpIds, columns);
  const differences: Differences = { changes: [], problems };

  // All fields of the article go into ONE request, and it has to be the first. Each change of the
  // article makes Reybex overwrite the Turkish name (WARNINGS #67). A new name sent before would be lost.
  if (newValues.length > 0) {
    differences.changes.push({
      column: 'article', oldValue: oldValues.join(', ') || undefined, newValue: newValues.join(', '),
      path: '/domains/material',
      body: { id: existingArticle.article.id, ...fields },
    });
  }

  for (const column of columns) {
    const columnDifferences =
      column.kind === 'name' ? compareName(column, csvRow, existingArticle.article)
      : 'attribute' in column ? compareLabel(column, csvRow, existingArticle, erpIds)
      : undefined;   // a field of the article, already compared above
    differences.changes.push(...columnDifferences?.changes ?? []);
    differences.problems.push(...columnDifferences?.problems ?? []);
  }
  return differences;
}

/**
 * Prints a change and sends it to Reybex. In a dry run it only prints.
 * @returns false if Reybex's firewall refused the text. Then only this value is missing, and the run goes on
 */
export async function sendChangeErp(erp: ErpClient, change: Change): Promise<boolean> {
  console.log(`      ${change.column}: ${shorten(change.oldValue)} -> ${shorten(change.newValue)}`);
  try {
    await erp.post(change.path, change.body);
    return true;
  } catch (error) {
    if (!isBlockedByFirewall(error)) throw error;
    console.log('      ! BLOCKED by the API firewall - not written');
    return false;
  }
}

/**
 * Reybex has a firewall that refuses some harmless texts, for example "Hafer* (10 %)" (WARNINGS #66).
 * We recognise it by an answer 403 without any explanation.
 */
const isBlockedByFirewall = (error: unknown) => error instanceof Error && / -> 403 \s*$/.test(error.message);

/** Makes a value short enough to print it in one line. */
export function shorten(value: unknown): string {
  if (value === undefined || value === null) return '(empty)';
  const text = String(value);
  return text.length > 70 ? `${text.slice(0, 67)}...` : text;
}
