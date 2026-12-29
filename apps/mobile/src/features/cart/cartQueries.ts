// Lets screens show and change the cart. A tap on + counts at once, without waiting for Medusa.

import { Alert } from 'react-native';
import { queryOptions, useMutation, useMutationState, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { appMemory } from '../../medusa/appMemory';
import { getCart, setQuantity } from './cart';

/**
 * The cart as Medusa knows it. A screen that uses it updates by itself when the cart changes.
 * Used in: cart.tsx, (tabs)/_layout.tsx for the number on the cart, and the two functions below.
 */
export const cartQuery = queryOptions({
  queryKey: ['cart'],
  queryFn: getCart,
  // Loading it once is enough: only this phone changes the
  // cart, and Medusa answers every change with the new one.
  staleTime: Infinity,
});

/** One tap on + or −. */
interface QuantityChange {
  variantId: string;
  /** The new total, not how many to add. 0 takes the size out of the cart. */
  quantity: number;
}

/**
 * Finds the changes that Medusa hasn't confirmed yet. The cart screen uses it to make the old total paler.
 * Used in: cart.tsx, and the two functions below.
 */
export const CART_CHANGES = { mutationKey: ['cart'], status: 'pending' } as const;

/**
 * Gives a component the function for changing the cart:
 *
 *   const setQuantity = useSetQuantity();
 *   setQuantity({ variantId, quantity: 3 });
 *
 * Quick taps wait in line, and outdated ones are skipped, so ten taps don't become ten requests.
 * If something goes wrong, the customer sees a message and we load the cart again.
 * Used in: QuantityStepper.tsx for − and +, and AddToCartButton.tsx for the first piece.
 */
export function useSetQuantity() {
  const { t } = useTranslation();
  const { mutate } = useMutation({
    mutationKey: CART_CHANGES.mutationKey,
    scope: { id: 'cart' }, // one change after another, in the order of the taps
    mutationFn: async (change: QuantityChange) => {
      const cart = await appMemory.ensureQueryData(cartQuery);
      // If the customer has tapped again in the meantime, we skip this change and send only the newest one.
      const newestChange = appMemory
        .getMutationCache()
        .findAll(CART_CHANGES)
        .map((mutation) => mutation.state.variables as QuantityChange)
        .findLast(({ variantId }) => variantId === change.variantId);
      return newestChange === change ? setQuantity(cart, change.variantId, change.quantity) : cart;
    },
    onSuccess: (cart) => appMemory.setQueryData(cartQuery.queryKey, cart),
    onError: () => {
      Alert.alert(t('cart.changeError'));
      // Maybe Medusa did save it and only the answer got lost. So we ask for the cart again, to be sure.
      return appMemory.invalidateQueries(cartQuery);
    },
  });
  return mutate;
}

/**
 * How many pieces of a size are in the cart, or 0 if there are none.
 * The last tap counts right away. If Medusa refuses it, the old number comes back by itself.
 * Used in: QuantityStepper.tsx, AddToCartButton.tsx and CartItemRow.tsx.
 */
export function useQuantity(variantId: string): number {
  const { data: confirmedQuantity = 0 } = useQuery({
    ...cartQuery,
    select: (cart) => cart.items.find((item) => item.variantId === variantId)?.quantity,
  });
  const pendingQuantities = useMutationState({
    filters: {
      ...CART_CHANGES,
      predicate: ({ state }) => (state.variables as QuantityChange).variantId === variantId,
    },
    select: ({ state }) => (state.variables as QuantityChange).quantity,
  });
  return pendingQuantities.at(-1) ?? confirmedQuantity;
}
