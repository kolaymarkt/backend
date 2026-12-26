/**
 * CASH: marks an invoice as paid when the customer paid cash at the door (W42).
 *
 * NOT BUILT YET (step 15 in docs/decisions/sync-design/Sync-refactor-and-build-plan.html).
 *
 *   1. take    the payment from Medusa. The courier enters it in the staff app
 *   2. check   does the invoice exist in Reybex already? If not, the payment waits
 *   3. book    the invoice as paid
 */
export {};   // makes this file a module. Goes away when the first code comes
