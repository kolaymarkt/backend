// The app's memory: what one screen has loaded, the next one can show right away.

import { QueryClient } from '@tanstack/react-query';

/**
 * There is only one for the whole app.
 * Inside a component it would be created again and again, and forget everything each time.
 * (In the help pages of TanStack Query, this is called the "query client".)
 * Used in: app/_layout.tsx, productQueries.ts and cartQueries.ts.
 */
export const appMemory = new QueryClient({
  defaultOptions: {
    queries: {
      /**
       * Loaded data counts as fresh for five minutes.
       * Until then we don't ask Medusa again, because names and prices rarely change.
       * Data that needs another time sets its own, like cartQuery.
       */
      staleTime: 5 * 60 * 1000,

      /** We keep data for half an hour after the last screen stopped using it, in case the customer comes back. */
      gcTime: 30 * 60 * 1000,

      /**
       * Phones lose their connection now and then, for example in a tunnel.
       * So we try twice more before showing an error.
       */
      retry: 2,
    },
  },
});
