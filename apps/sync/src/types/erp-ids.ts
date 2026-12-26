/**
 * The Reybex tables that an article points to. An article doesn't contain the word "Egetürk",
 * it contains the id of the entry "Egetürk" in the table `brand`.
 */
export type ErpTable =
  | 'matGroup' | 'unit' | 'vatKey' | 'materialType' | 'matStatus' | 'attribute' | 'country' | 'brand' | 'attributeOption';

/**
 * For every table: a list that finds the id for a name.
 *
 *   ids.brand.get('Egetürk')   →  1797797169031001
 *   ids.unit.get('GR')         →  1784589941…
 *
 * We need it because the CSV contains names, but Reybex only accepts ids.
 * `Record<ErpTable, …>` means: an object that has one such list for each table above.
 */
export type ErpIds = Record<ErpTable, Map<string, number>>;
