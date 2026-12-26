import type { MedusaClient } from '../../connections/medusa-client.ts';
import type { UpsertAnswer } from '../../interfaces/medusa.ts';
import type { CatalogRecord } from '../../types/catalog-record.ts';

/** Medusa accepts at most 50 products per request (decision B35). */
const PRODUCTS_PER_REQUEST = 50;

/**
 * Step 3 of the products service: sends the products to Medusa, 50 per request, and adds up the answers.
 *
 * If a request fails, the run stops there. The products before it are already saved, and
 * sending them again does no harm. So simply start the run once more.
 */
export async function sendToMedusa(medusa: MedusaClient, records: CatalogRecord[]): Promise<UpsertAnswer> {
  const total: UpsertAnswer = { created: 0, updated: 0, rejected: [] };

  for (let start = 0; start < records.length; start += PRODUCTS_PER_REQUEST) {
    const batch = records.slice(start, start + PRODUCTS_PER_REQUEST);
    const end = start + batch.length;

    // If it fails, we add which products were affected. `cause` keeps the original error.
    const answer = await medusa.upsertProducts(batch).catch(error => {
      const savedBefore = total.created + total.updated;
      throw new Error(`products ${start + 1}-${end} (${batch[0]!.sku} to ${batch.at(-1)!.sku}) failed. ` +
                      `Saved before that: ${savedBefore}`, { cause: error });
    });

    total.created += answer.created;
    total.updated += answer.updated;
    total.rejected.push(...answer.rejected);
    if (records.length > PRODUCTS_PER_REQUEST) console.log(`  sent ${end} of ${records.length}`);
  }
  return total;
}
