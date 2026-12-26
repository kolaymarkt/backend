// POST /admin/catalog/upsert — the only door for products (B4, B5).
//
// The sync service sends contract records (catalog/types.ts), at most 50 per
// request (B35). Everything under /admin needs a login or a secret API key;
// Medusa checks that before this file runs.

import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { MedusaError } from "@medusajs/framework/utils";
import { checkRecords } from "../../../../catalog/check";
import { upsertCatalog } from "../../../../catalog/upsert";

const MAX_PER_REQUEST = 50;

export async function POST(
  req: MedusaRequest<{ records?: unknown }>,
  res: MedusaResponse
) {
  const records = req.body?.records;
  if (!Array.isArray(records) || !records.length || records.length > MAX_PER_REQUEST) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Send { "records": [ … ] } with 1 to ${MAX_PER_REQUEST} records.`
    );
  }

  const { good, rejected } = checkRecords(records);

  // Never hide what is missing here: a request is only a part of the catalog.
  const { created, updated } = good.length
    ? await upsertCatalog(req.scope, good, { deactivateMissing: false })
    : { created: 0, updated: 0 };

  res.json({ created, updated, rejected });
}
