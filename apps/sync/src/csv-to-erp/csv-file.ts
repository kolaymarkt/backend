import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CsvRow } from '../types/csv-column.ts';

/** The CSV that is used if you don't name another one with --csv. The docs folder is next to this repository. */
export const DEFAULT_CSV = resolve(
  import.meta.dirname, '../../../../../docs/data/products/productswithgtin/products_sample.csv');

/**
 * Opens a CSV file and returns its lines as objects:
 * [{ sku: "20001", brand: "Efepaşa", … }, { sku: "20002", … }]
 */
export function readCsv(path: string): CsvRow[] {
  const csvRows = parseCsv(readFileSync(path, 'utf8'));
  checkSkus(csvRows);
  return csvRows;
}

/**
 * Turns the text of a CSV file into lines and cells.
 *
 *   sku;brand            →   [{ sku: "20001", brand: "Gazi" }]
 *   "20001";"Gazi"
 *
 * Why not simply split at every semicolon? Because a cell can contain semicolons and line breaks
 * itself: "Rindfleisch; Salz". They only count as text if they stand between quotes. So we
 * read letter by letter and remember if we are between quotes.
 * Two quotes in a row ("") stand for one real quote.
 */
export function parseCsv(fileText: string): CsvRow[] {
  const lines: string[][] = [];
  let cells: string[] = [];
  let cellContent = '';
  /** true while we are between two quotes. Then ; and line breaks are normal letters. */
  let insideQuotes = false;

  const finishCell = () => { cells.push(cellContent); cellContent = ''; };
  const finishLine = () => { finishCell(); lines.push(cells); cells = []; };

  for (let position = 0; position < fileText.length; position++) {
    const letter = fileText[position];

    if (insideQuotes) {
      if (letter !== '"') cellContent += letter;
      else if (fileText[position + 1] === '"') { cellContent += '"'; position++; }
      else insideQuotes = false;
    } else if (letter === '"') insideQuotes = true;
    else if (letter === ';') finishCell();
    else if (letter === '\n') { cellContent = cellContent.replace(/\r$/, ''); finishLine(); }   // Windows ends lines with \r\n
    else cellContent += letter;
  }
  if (cellContent || cells.length > 0) finishLine();   // the last line may have no line break

  // The first line contains the column names, all others are products. Empty lines are ignored.
  const [headers = [], ...productLines] = lines;
  return productLines
    .filter(line => line.some(Boolean))
    .map(line => Object.fromEntries(headers.map((header, position) => [header, line[position] ?? ''])));
}

/**
 * Stops the run if a SKU stands in the file more than once. The import would create two articles
 * with the same number, and the update would write one line and then overwrite it with the other.
 */
export function checkSkus(csvRows: CsvRow[]): void {
  const skus = csvRows.map(csvRow => cell(csvRow, 'sku'));
  const repeatedSkus = new Set(skus.filter((sku, position) => skus.indexOf(sku) !== position));
  if (repeatedSkus.size > 0) throw new Error(`BLOCKER: more than once in the CSV: ${[...repeatedSkus].join(', ')}`);
}

/**
 * Stops the run if the columns of the file are not exactly the expected ones.
 * Without this check, a renamed column would look like a column with only empty cells.
 */
export function checkColumns(csvRows: CsvRow[], expectedHeaders: string[]): void {
  const actualHeaders = Object.keys(csvRows[0] ?? {});
  const missingHeaders = expectedHeaders.filter(header => !actualHeaders.includes(header));
  const unknownHeaders = actualHeaders.filter(header => !expectedHeaders.includes(header));

  if (missingHeaders.length > 0 || unknownHeaders.length > 0) {
    throw new Error(`BLOCKER: wrong CSV headers - missing: ${missingHeaders.join(', ') || 'none'} - ` +
                    `unknown: ${unknownHeaders.join(', ') || 'none'}`);
  }
}

/** The content of one cell, without spaces at the beginning and end. '' if there is no such column. */
export const cell = (csvRow: CsvRow, header: string) => (csvRow[header] ?? '').trim();

/**
 * Turns a German number into a JavaScript number: "20,69" → 20.69 and "1.234,56" → 1234.56
 *
 * An empty cell gives undefined and not 0, because "not stated" is something else than zero.
 * ⚠️ Without a comma, a dot is read as a decimal point: "1.669" → 1.669, not 1669.
 */
export function toNumber(text: string): number | undefined {
  if (text === '') return undefined;
  const number = Number(text.includes(',') ? text.replaceAll('.', '').replace(',', '.') : text);
  return Number.isFinite(number) ? number : undefined;
}

/**
 * Turns the VAT rate from the CSV into Reybex's code: "7" → "U7", "19" → "U19".
 * Anything else gives undefined, because other rates don't exist for our goods.
 */
export function toVatKey(vat: string): 'U7' | 'U19' | undefined {
  if (vat === '7') return 'U7';
  if (vat === '19') return 'U19';
  return undefined;
}
