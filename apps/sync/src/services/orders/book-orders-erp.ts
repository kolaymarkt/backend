/**
 * ORDERS: books every packed order in Reybex, exactly once.
 *
 * NOT BUILT YET (steps 13 and 14 in docs/decisions/sync-design/Sync-refactor-and-build-plan.html).
 *
 * When the staff has packed an order and taps "Paketlendi", Medusa saves a task: "book this order".
 * Every few seconds, this service looks for such tasks:
 *
 *   1. take    the oldest task from Medusa
 *   2. check   is there already a document with our order number in Reybex?
 *   3. book    if not: create the delivery note and the invoice in Reybex,
 *              then save Reybex's document number in Medusa
 *
 * Orders are different from products. Sending a product twice does no harm, but booking an order
 * twice gives two invoices. That's why step 2 is so important.
 *
 * Rules
 *   - Orders always come first, before all other services.
 *   - If Reybex doesn't answer, the order simply waits. That doesn't count as a failed try.
 *   - If one order fails three times, a person is informed, and the next orders go on.
 */
export {};   // makes this file a module. Goes away when the first code comes
