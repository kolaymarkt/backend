/**
 * BUTCHER: books in Reybex that a carcass was cut into pieces.
 *
 * NOT BUILT YET (step 15 in docs/decisions/sync-design/Sync-refactor-and-build-plan.html).
 *
 *   1. take    what the butcher scanned in the staff app: the carcass, each weighed piece, "carcass finished"
 *   2. check   is everything before it already booked? The order matters
 *   3. book    carcass in, pieces in, carcass out. All with the same lot number (W47)
 */
export {};   // makes this file a module. Goes away when the first code comes
