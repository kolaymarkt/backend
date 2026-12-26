import type { Differences } from '../interfaces/csv-to-erp.ts';
import type { ErpArticle } from '../interfaces/erp.ts';
import type { CsvColumn, CsvRow } from '../types/csv-column.ts';
import type { ErpIds } from '../types/erp-ids.ts';
import { cell, toNumber, toVatKey } from './csv-file.ts';
import { findId } from './erp-ids.ts';

/** What the CSV wants to change in the fields of an article. */
interface FieldDifferences {
  /** The new content, ready to be sent: { capacityUnit: 500, brand: { id: 12 } } */
  fields: Record<string, unknown>;
  /** The old and the new content for the printed line: ["inhalt 400", "brand Gazi"] and ["inhalt 500", "brand Eti"] */
  oldValues: string[];
  newValues: string[];
  /** Cells that we don't understand, for example a brand that Reybex doesn't have. */
  problems: string[];
}

/**
 * Compares the fields of the article itself with the CSV: price, brand, category, pack size, VAT …
 * Names in other languages and the label are stored in other tables, see compareName() and compareLabel().
 *
 * An empty cell means "not stated" and is never a difference.
 *
 * @param article the article in Reybex. With {} every filled cell is a difference. That's how the
 *   import gets all fields for a new article
 */
export function compareFields(
  csvRow: CsvRow, article: Partial<ErpArticle>, erpIds: ErpIds, columns: readonly CsvColumn[],
): FieldDifferences {
  const differences: FieldDifferences = { fields: {}, oldValues: [], newValues: [], problems: [] };

  /** Adds one difference to the result. */
  const addDifference = (header: string, fields: object, oldValue: unknown, newValue: unknown) => {
    Object.assign(differences.fields, fields);
    // != with one "=" on purpose: not null and not undefined
    if (oldValue != null) differences.oldValues.push(`${header} ${oldValue}`);
    differences.newValues.push(`${header} ${newValue}`);
  };

  for (const { header, ...column } of columns) {
    const cellText = cell(csvRow, header);
    if (cellText === '') continue;

    if (column.kind === 'field') {
      const newValue = column.isNumber ? toNumber(cellText) : cellText;
      const oldValue = article[column.field];
      if (newValue === undefined) differences.problems.push(`${header}: "${cellText}" is not a number - not written`);
      else if (newValue !== oldValue) addDifference(header, { [column.field]: newValue }, oldValue, newValue);
    }

    if (column.kind === 'reference') {
      // We compare the ids and not the names, because a name can be changed in Reybex.
      const newId = erpIds[column.table].get(cellText);
      const oldEntry = article[column.field];
      if (newId === undefined) differences.problems.push(`${header}: Reybex has no ${column.table} "${cellText}" - not written`);
      else if (newId !== oldEntry?.id) {
        addDifference(header, { [column.field]: { id: newId } }, oldEntry?.code ?? oldEntry?.name, cellText);
      }
    }

    if (column.kind === 'vat') {
      // Reybex needs two fields for the VAT rate, the code and the switch "reduced". Both have to be right.
      const newVatCode = toVatKey(cellText);
      const isReduced = newVatCode === 'U7';
      const oldVatKey = article.vatKey;
      if (!newVatCode) {
        differences.problems.push(`vat: "${cellText}" is not 7 or 19 - not written`);
      } else if (newVatCode !== oldVatKey?.code || isReduced !== article.isVatKeyReduced) {
        addDifference(header, { vatKey: { id: findId(erpIds, 'vatKey', newVatCode) }, isVatKeyReduced: isReduced },
          oldVatKey && `${oldVatKey.code} (reduced: ${article.isVatKeyReduced})`, cellText);
      }
    }
  }
  return differences;
}

/** Compares the product name in one language. */
export function compareName(
  { header, language }: Extract<CsvColumn, { kind: 'name' }>, csvRow: CsvRow, article: ErpArticle,
): Differences {
  const differences: Differences = { changes: [], problems: [] };
  const newName = cell(csvRow, header);
  const translations = article.translations ?? [];
  const [existingTranslation, ...duplicates] = translations.filter(translation => translation.language === language);

  if (newName === '' || (existingTranslation?.name === newName && duplicates.length === 0)) return differences;
  if (duplicates.length > 0) {
    differences.problems.push(`${header}: ${duplicates.length + 1} ${language} names - not touched`);
    return differences;
  }

  // When Reybex creates an article, it copies the German name into the Turkish one (WARNINGS #65).
  // Nobody has translated that, so we treat such a name as if it were empty.
  const germanName = translations.find(translation => translation.language === 'de')?.name;
  const isCopyOfGerman = language !== 'de' && existingTranslation?.name === germanName;

  differences.changes.push({
    column: header,
    oldValue: isCopyOfGerman ? undefined : existingTranslation?.name ?? undefined,
    newValue: newName,
    path: '/domains/materialTranslation',
    // With an id, Reybex changes that name. Without it, the article would get a second one.
    body: { id: existingTranslation?.id, material: { id: article.id }, language, name: newName },
  });
  return differences;
}
