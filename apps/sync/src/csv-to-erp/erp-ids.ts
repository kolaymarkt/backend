import type { ErpClient } from '../connections/erp/erp-client.ts';
import { readTableErp } from '../connections/erp/read-table-erp.ts';
import type { ErpIds, ErpTable } from '../types/erp-ids.ts';

/** One entry of a Reybex table. Each table fills other fields: a unit has a `code`, an option has an `optionCode`. */
interface TableEntry {
  id: number;
  code?: string;
  name?: string;
  translatedName?: string;
  attributeCode?: string;
  optionCode?: string;
  attribute?: { attributeCode?: string };
}

/**
 * Reads all tables that an article points to: brands, categories, units, countries …
 * We need them to replace the names in the CSV by Reybex's ids. This happens once per run.
 *
 * Everything has to exist in Reybex already. If the CSV contains a new brand, create it in
 * Reybex first. These tools never create brands or categories.
 */
export async function readErpIds(erp: ErpClient): Promise<ErpIds> {
  /** Reads one table and returns a list "name → id". `nameOf` says which field contains the name. */
  const readIds = async (table: ErpTable, nameOf: (entry: TableEntry) => string | undefined) => {
    const idByName = new Map<string, number>();
    for (const entry of await readTableErp<TableEntry>(erp, table)) {
      const name = nameOf(entry)?.trim();
      if (name) idByName.set(name, entry.id);
    }
    return idByName;
  };

  const attributeIds = await readIds('attribute', entry => entry.attributeCode);

  return {
    attribute: attributeIds,
    // Deleted attributes keep their options in Reybex, with the same codes (WARNINGS #61).
    // So we only take an option if its attribute still exists.
    attributeOption: await readIds('attributeOption', ({ attribute: owner, optionCode }) =>
      owner?.attributeCode && optionCode && attributeIds.has(owner.attributeCode)
        ? optionKey(owner.attributeCode, optionCode)
        : undefined),
    matGroup: await readIds('matGroup', entry => entry.code),
    unit: await readIds('unit', entry => entry.code),
    vatKey: await readIds('vatKey', entry => entry.code),
    matStatus: await readIds('matStatus', entry => entry.code),
    country: await readIds('country', entry => entry.code),
    // These two have no code that we could use, so we find them by their name.
    materialType: await readIds('materialType', entry => entry.translatedName ?? entry.name),
    brand: await readIds('brand', entry => entry.name),
  };
}

/**
 * Builds the name under which we find an option: optionKey('food_traces', 'milk') → "food_traces|milk".
 * "milk" alone isn't enough, because food_allergens has an option "milk", too.
 */
export const optionKey = (attribute: string, option: string) => `${attribute}|${option}`;

/**
 * Finds the id for a name that stands in our own code, for example findId(ids, 'unit', 'ST').
 * If Reybex doesn't have it, something is set up wrong, and the run stops with a message that
 * lists all names that do exist.
 *
 * For names from the CSV, use ids.brand.get(…) and report the problem. One wrong cell must not stop the run.
 */
export function findId(erpIds: ErpIds, table: ErpTable, name: string): number {
  const id = erpIds[table].get(name);
  if (id === undefined) {
    throw new Error(`${JSON.stringify(name)} is not in the Reybex ${table} table.\n` +
                    `Available: ${[...erpIds[table].keys()].sort().join(', ')}`);
  }
  return id;
}
