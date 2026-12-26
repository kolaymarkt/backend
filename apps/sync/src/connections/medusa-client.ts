import type { UpsertAnswer } from '../interfaces/medusa.ts';
import type { CatalogRecord } from '../types/catalog-record.ts';
import { readPassword } from './keychain.ts';
import { sendRequest } from './send-request.ts';

/** Where Medusa runs. Today only on this Mac, later this becomes a setting. */
const ADDRESS = 'http://localhost:9000';

/**
 * Prepares the connection to Medusa: reads the secret key and creates the client.
 * Nothing is sent yet. The first request is the first call of a method below.
 */
export function connectMedusa(): MedusaClient {
  return new MedusaClient(readPassword('kolay-medusa-local'));
}

/**
 * The connection to Medusa, the backend of the shop. Everything that sync does in Medusa goes
 * through this class. Today it can do one thing: save products.
 */
export class MedusaClient {
  /** The admin key (sk_…). The # makes it private: code outside this class can't read it. */
  readonly #secretKey: string;

  constructor(secretKey: string) {
    this.#secretKey = secretKey;
  }

  /**
   * Saves products in the shop. "Upsert" means update or insert: Medusa looks for the SKU, updates
   * the product if it exists, and creates it if not. So sending a product twice does no harm.
   *
   * @param records at most 50 products, otherwise Medusa refuses the request
   * @returns how many were created and updated, and which ones Medusa refused
   */
  async upsertProducts(records: CatalogRecord[]): Promise<UpsertAnswer> {
    const answer = await sendRequest({
      method: 'POST',
      url: `${ADDRESS}/admin/catalog/upsert`,
      user: this.#secretKey,
      body: { records },
    });
    return answer as UpsertAnswer;
  }
}
