/**
 * RUNNER: starts the services by itself, one after the other. This is the queue.
 *
 * NOT BUILT YET (step 10 in docs/decisions/sync-design/Sync-refactor-and-build-plan.html).
 * Until then, a person starts everything by hand with the commands in src/scripts/.
 *
 * It will walk through this list again and again, from top to bottom, and run every service that is due:
 *
 *   orders → returns → butcher → cash → invoice-pdf → stock → staff-lists → products → scale-list
 *
 * The order is the priority: bookings first, products late.
 *
 * Rules
 *   - Only one service runs at a time. So they can't disturb each other or exceed Reybex's request limit.
 *   - No service starts itself. There is no timer beside this queue.
 *   - Commands that a person starts have to wait for their turn, too.
 *   - Every service has a time limit. If one hangs, it is stopped, and the next one starts.
 *   - An error in one service never stops the others.
 */
export {};   // makes this file a module. Goes away when the first code comes
