/**
 * One difference between the CSV and Reybex, together with the request that would correct it.
 * In a dry run it's only printed, with --commit it's sent.
 */
export interface Change {
  /** The CSV column. "article" if several fields of the article change together in one request. */
  column: string;
  /** What Reybex has now, only for the printed line. Undefined means: nothing yet. */
  oldValue: unknown;
  /** What it should be, also only for the printed line. */
  newValue: unknown;
  /** The address of the request, for example "/domains/material" … */
  path: string;
  /** … and its content. */
  body: Record<string, unknown>;
}

/** The result of comparing one article with its line in the CSV. */
export interface Differences {
  /** What we can correct by sending a request. */
  changes: Change[];
  /** What a person has to look at, for example an allergen that only Reybex has. */
  problems: string[];
}
