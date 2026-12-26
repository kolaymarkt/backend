// apps/mobile/src/lib/queryClient.ts
//
// One QueryClient for the whole app — it IS the cache, so a second instance
// would mean a second, silently diverging copy of every product.
//
// Created at module scope, not inside a component: a component body runs on
// every render, and a QueryClient built there would throw the cache away each
// time the tree re-rendered.

import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      /**
       * How long fetched data counts as fresh. Within this window, navigating
       * back to a screen shows the cache with NO network call at all.
       *
       * Five minutes suits a catalog: prices and names change when someone edits
       * them in Admin, not second to second. Anything that must be current —
       * cart totals, delivery-slot capacity — overrides this per query rather
       * than lowering it globally.
       */
      staleTime: 5 * 60 * 1000,

      /** Keep unused data cached this long before dropping it (default 5 min). */
      gcTime: 30 * 60 * 1000,

      /**
       * Mobile networks fail transiently in a way home wifi does not — a train
       * tunnel is not a bug. Two retries with Query's exponential backoff, then
       * show the error state.
       */
      retry: 2,
    },
  },
});
