/**
 * What Medusa answers after we have sent products.
 * Example: { created: 0, updated: 49, rejected: [{ sku: "20417", reasons: ["no Turkish name"] }] }
 */
export interface UpsertAnswer {
  /** New products. */
  created: number;
  /** Products that existed already and now have the new data. */
  updated: number;
  /** Products that Medusa did not save, each with the reasons. The other products of the same request are saved. */
  rejected: { sku: string; reasons: string[] }[];
}
