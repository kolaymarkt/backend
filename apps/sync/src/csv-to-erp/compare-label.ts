import type { Differences } from '../interfaces/csv-to-erp.ts';
import type { ArticleWithValues, ErpAttributeValue } from '../interfaces/erp.ts';
import type { CsvColumn, CsvRow } from '../types/csv-column.ts';
import type { ErpIds } from '../types/erp-ids.ts';
import { cell, toNumber } from './csv-file.ts';
import { findId, optionKey } from './erp-ids.ts';

/** Only the columns that belong to the label. `Extract` picks them: all kinds that have an `attribute`. */
type LabelColumn = Extract<CsvColumn, { attribute: string }>;

/**
 * Compares one CSV column with the label of an article: ingredients, nutrition, allergens …
 *
 * What is missing or different becomes a change. An allergen that only Reybex has is reported,
 * but never removed: if we removed it by mistake, somebody could get sick.
 */
export function compareLabel(
  column: LabelColumn, csvRow: CsvRow, { article, labelValues }: ArticleWithValues, erpIds: ErpIds,
): Differences {
  const differences: Differences = { changes: [], problems: [] };
  const cellText = cell(csvRow, column.header);
  const newContents = contentsOfCell(column, cellText);
  const storedValues = labelValues.filter(value => value.attribute?.attributeCode === column.attribute);

  if (column.kind === 'number' && cellText !== '' && newContents.length === 0) {
    differences.problems.push(`${column.header}: "${cellText}" is not a number - not written`);
  }

  // Allergens and traces are lists: each allergen is a value of its own. Everything else exists only once.
  const isList = column.kind === 'flag' || column.kind === 'options';

  for (const newContent of newContents) {
    if (isOption(column) && !erpIds.attributeOption.has(optionKey(column.attribute, String(newContent)))) {
      differences.problems.push(`${column.header}: Reybex has no option "${newContent}" - not written`);
      continue;
    }

    const [existingValue, ...duplicates] = isList
      ? storedValues.filter(value => contentOfValue(value) === newContent)
      : storedValues;
    const oldContent = existingValue && contentOfValue(existingValue);

    if (duplicates.length > 0) {
      // We can't know which one is right, so we touch neither.
      differences.problems.push(`${column.header}: ${duplicates.length + 1} values for ${column.attribute} - not touched`);
    } else if (oldContent !== newContent) {
      differences.changes.push({
        column: column.header, oldValue: oldContent, newValue: newContent,
        path: '/domains/materialAttributeValue',
        body: labelRequest(column, article.id, newContent, erpIds, existingValue?.id),
      });
    }
  }

  if (isList) {
    // A flag column such as alg_milk only speaks about its own option. A column such as traces
    // speaks about all of them, but an empty cell says nothing at all.
    const extraOptions = storedValues.map(contentOfValue).filter(option =>
      (column.kind === 'flag' ? option === column.option : newContents.length > 0) && !newContents.includes(option!));
    for (const option of extraOptions) {
      differences.problems.push(`${column.header}: Reybex has ${option}, the CSV does not - not removed`);
    }
  }
  return differences;
}

/**
 * Translates a CSV cell into the contents that the label should have:
 *
 *   fat_g      "34,7"             →  [34.7]
 *   alg_milk   "1"                →  ["milk"]
 *   traces     "celery,mustard"   →  ["celery", "mustard"]
 *   empty cell                    →  []
 */
function contentsOfCell(column: LabelColumn, cellText: string): (string | number)[] {
  if (cellText === '') return [];
  switch (column.kind) {
    case 'number': {
      const number = toNumber(cellText);
      return number === undefined ? [] : [number];
    }
    case 'flag':
      return cellText === '1' ? [column.option] : [];
    case 'options':
      return cellText.split(',').map(option => option.trim()).filter(Boolean);
    default:
      return [cellText];
  }
}

/** True if the content is a choice from a list in Reybex, and not a free text or a number. */
const isOption = ({ kind }: LabelColumn) => kind === 'choice' || kind === 'flag' || kind === 'options';

/** The content of a label value. Reybex has four fields for it, and fills exactly one. */
function contentOfValue(labelValue: ErpAttributeValue): string | number | undefined {
  return labelValue.attributeOption?.optionCode ?? labelValue.text ?? labelValue.decimalValue ?? labelValue.numberValue ?? undefined;
}

/**
 * Builds the request that saves one label value.
 * @param existingValueId the id of the value, if there is one. Then Reybex changes it. Without an id, it adds a new one
 */
function labelRequest(
  column: LabelColumn, articleId: number, content: string | number, erpIds: ErpIds, existingValueId?: number,
): Record<string, unknown> {
  const { kind, attribute } = column;
  const request = { id: existingValueId, material: { id: articleId }, attribute: { id: findId(erpIds, 'attribute', attribute) } };

  if (isOption(column)) {
    return { ...request, attributeOption: { id: findId(erpIds, 'attributeOption', optionKey(attribute, String(content))) } };
  }
  return { ...request, [kind === 'number' ? 'decimalValue' : 'text']: content };
}
