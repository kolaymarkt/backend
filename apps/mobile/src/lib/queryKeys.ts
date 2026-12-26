// apps/mobile/src/lib/queryKeys.ts
//
// Every cache key in one place.
//
// A query key is just an array, and nothing type-checks the strings inside it —
// `['prodcuts', locale]` compiles fine and silently becomes a second, empty
// cache entry. Worse, invalidating a key you typed by hand somewhere else fails
// quietly: no error, the screen just never refreshes.
//
// Defining them here makes the keys autocompletable, greppable and typo-proof,
// and gives one obvious answer to "what invalidates this?".
//
// The shape is hierarchical on purpose. React Query matches keys by PREFIX, so a
// broader key invalidates everything beneath it:
//
//   invalidateQueries({ queryKey: catalogKeys.all })        -> every catalog query
//   invalidateQueries({ queryKey: catalogKeys.lists() })    -> every product list
//   invalidateQueries({ queryKey: catalogKeys.list('tr') }) -> just the Turkish list
//
// `as const` matters: it keeps the arrays as readonly tuples of literal types
// rather than widening to string[], which is what makes the keys comparable.

import type { Locale } from '@grocery/shared';

export const catalogKeys = {
  /** Root of every catalog key — the prefix everything below shares. */
  all: ['catalog'] as const,

  /** All product lists, regardless of locale. */
  lists: () => [...catalogKeys.all, 'list'] as const,
  /** One product list, for one language. */
  list: (locale: Locale) => [...catalogKeys.lists(), locale] as const,

  /** All single-product queries. */
  details: () => [...catalogKeys.all, 'detail'] as const,
  /** One product, in one language. */
  detail: (id: string, locale: Locale) =>
    [...catalogKeys.details(), id, locale] as const,
} as const;
