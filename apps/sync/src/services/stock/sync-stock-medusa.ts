/**
 * STOCK: tells the shop how many pieces of each product it can sell.
 *
 * NOT BUILT YET (step 11 in docs/decisions/sync-design/Sync-refactor-and-build-plan.html).
 * Until then, the shop doesn't know any stock: every product counts as available.
 *
 * It will work like the products service, every few minutes:
 *
 *   1. get     the stock of all articles from Reybex
 *   2. check   calculate what the shop may sell
 *   3. send    the quantities to Medusa
 *
 * Example: Reybex has 7 pieces, the safety buffer is 2 → the shop may sell 5.
 * The buffer is there because the store sells the same goods. Without it, somebody could order
 * the last piece while another customer is carrying it to the till.
 *
 * Rules
 *   - An article without a stock entry has 0 pieces.
 *   - The result is never below 0, even if Reybex says -3.
 *   - If more than 10 % of the articles are missing in the answer, send nothing. Old numbers are
 *     better than wrong ones.
 *   - Only send the quantity. What customers have already ordered ("reservations") belongs to Medusa (B6).
 */
export {};   // makes this file a module. Goes away when the first code comes
