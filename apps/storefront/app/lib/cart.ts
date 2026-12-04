/**
 * Cart helpers shared by server and browser code: the form "protocol" used to
 * change the cart, and optimistic updates.
 *
 * Every cart change is an HTML form POST to `/cart` with an `intent` field.
 * Plain forms work before JavaScript loads (the browser navigates to /cart);
 * once it has loaded, components use fetchers so the page doesn't navigate,
 * and `useOptimisticCart` shows the change before the server answers.
 */
import {useFetchers} from 'react-router';
import type {Cart, CartLine, Money} from '@hydrogen-tryout/types';

/** Where cart forms are posted (the `action` of `routes/cart.tsx`). */
export const CART_ACTION_PATH = '/cart';

/**
 * Highest quantity allowed per line. Must match `MAX_LINE_QUANTITY` in
 * `apps/api/src/lib/cart-store.ts`, which enforces it.
 */
export const MAX_LINE_QUANTITY = 99;

/** What the `/cart` action returns to the page (and to fetchers). */
export interface CartActionResult {
  /** The cart after the change, or `null` if there's no cart. */
  cart: Cart | null;
  /** A message to show the shopper when the change failed; `null` on success. */
  error: string | null;
}

/** A requested cart change, parsed from a submitted form. */
export type CartIntent =
  | {type: 'add'; merchandiseId: string; quantity: number}
  | {type: 'update'; lineId: string; quantity: number}
  | {type: 'remove'; lineId: string};

/**
 * Reads a cart change from form data. Field names: `intent` ("add" |
 * "update" | "remove"), `merchandiseId`, `lineId` and `quantity` (defaults
 * to 1 when adding).
 *
 * @param formData - The submitted form.
 * @returns The intent, or `null` if the form isn't a valid cart change.
 */
export function parseCartIntent(formData: FormData): CartIntent | null {
  const intent = formData.get('intent');
  const rawQuantity = formData.get('quantity');
  const quantity = rawQuantity === null ? Number.NaN : Number(rawQuantity);

  switch (intent) {
    case 'add': {
      const merchandiseId = formData.get('merchandiseId');
      if (typeof merchandiseId !== 'string' || !merchandiseId) return null;
      return {
        type: 'add',
        merchandiseId,
        quantity: rawQuantity === null ? 1 : quantity,
      };
    }
    case 'update': {
      const lineId = formData.get('lineId');
      if (typeof lineId !== 'string' || !lineId || Number.isNaN(quantity)) {
        return null;
      }
      return {type: 'update', lineId, quantity};
    }
    case 'remove': {
      const lineId = formData.get('lineId');
      if (typeof lineId !== 'string' || !lineId) return null;
      return {type: 'remove', lineId};
    }
    default:
      return null;
  }
}

/**
 * Multiplies a price by a quantity, working in cents to avoid floating-point errors.
 *
 * @param price - Unit price.
 * @param quantity - Number of units.
 * @returns The total as `Money`.
 */
function times(price: Money, quantity: number): Money {
  const cents = Math.round(Number(price.amount) * 100) * quantity;
  return {amount: (cents / 100).toFixed(2), currencyCode: price.currencyCode};
}

/**
 * Returns a copy of the cart with not-yet-confirmed changes applied, so the
 * UI can update immediately. The server's answer replaces it moments later.
 *
 * - update / remove: change or drop the line and recompute its total.
 * - add: if the variant is already in the cart its line grows; otherwise only
 *   `totalQuantity` grows (the line's details aren't known until the server
 *   answers), which is enough to update the header badge.
 *
 * @param cart - The last cart from the server, or `null` if there's none yet.
 * @param intents - Pending changes, oldest first.
 * @returns The adjusted cart (`null` only if there was no cart and nothing pending).
 */
export function applyPendingIntents(
  cart: Cart | null,
  intents: CartIntent[],
): Cart | null {
  if (intents.length === 0) return cart;

  let lines: CartLine[] = cart?.lines ?? [];
  let unattachedAdds = 0;

  for (const intent of intents) {
    if (intent.type === 'remove') {
      lines = lines.filter((line) => line.id !== intent.lineId);
      continue;
    }

    const isAdd = intent.type === 'add';
    const target = lines.find((line) =>
      isAdd
        ? line.merchandise.id === intent.merchandiseId
        : line.id === intent.lineId,
    );
    if (!target) {
      if (isAdd) unattachedAdds += intent.quantity;
      continue;
    }

    const quantity = isAdd
      ? target.quantity + intent.quantity
      : intent.quantity;
    lines =
      quantity <= 0
        ? lines.filter((line) => line !== target)
        : lines.map((line) =>
            line === target
              ? {
                  ...line,
                  quantity,
                  cost: {totalAmount: times(line.merchandise.price, quantity)},
                }
              : line,
          );
  }

  const currencyCode =
    cart?.cost.subtotalAmount.currencyCode ??
    lines[0]?.cost.totalAmount.currencyCode ??
    'USD';
  const subtotalCents = lines.reduce(
    (sum, line) => sum + Math.round(Number(line.cost.totalAmount.amount) * 100),
    0,
  );

  return {
    id: cart?.id ?? 'pending',
    updatedAt: cart?.updatedAt ?? '',
    lines,
    totalQuantity:
      lines.reduce((sum, line) => sum + line.quantity, 0) + unattachedAdds,
    cost: {
      subtotalAmount: {
        amount: (subtotalCents / 100).toFixed(2),
        currencyCode,
      },
    },
  };
}

/**
 * React hook: the cart with every in-flight cart submission applied.
 *
 * It reads all active fetchers (React Router's in-page form submissions),
 * keeps those posting to `/cart`, and applies them with `applyPendingIntents`.
 *
 * @param cart - The cart from a loader.
 * @returns The cart as it will look once pending submissions succeed.
 */
export function useOptimisticCart(cart: Cart | null): Cart | null {
  const pending = useFetchers()
    .filter(
      (fetcher) =>
        fetcher.formAction === CART_ACTION_PATH && fetcher.formData != null,
    )
    .map((fetcher) => parseCartIntent(fetcher.formData!))
    .filter((intent): intent is CartIntent => intent !== null);

  return applyPendingIntents(cart, pending);
}
