/**
 * Server-side cart logic: links the shopper's session to a cart on the mock
 * API, and carries out cart changes submitted to the `/cart` action.
 *
 * Only the cart id is stored in the session cookie; the cart itself lives on
 * the API. Hydrogen's `server.ts` writes the cookie whenever the session changes.
 */
import type {Cart} from '@hydrogen-tryout/types';
import {ApiError, type ApiClient} from '~/lib/api.server';
import {parseCartIntent, type CartActionResult} from '~/lib/cart';

/** Session key holding the cart id. */
export const CART_SESSION_KEY = 'cartId';

/** The parts of the session this module uses (`AppSession` provides them). */
export interface CartSession {
  get(key: string): unknown;
  set(key: string, value: string): void;
  unset(key: string): void;
}

/**
 * Reads the cart id from the session.
 *
 * @param session - The request's session.
 * @returns The id, or `undefined` if this visitor has no cart yet.
 */
function cartIdFrom(session: CartSession): string | undefined {
  const id = session.get(CART_SESSION_KEY);
  return typeof id === 'string' && id ? id : undefined;
}

/**
 * Loads the visitor's cart.
 *
 * @param api - Mock API client.
 * @param session - The request's session.
 * @returns The cart, or `null` if there's none. A stale id (e.g. the API
 *   restarted and lost its in-memory carts) is removed from the session.
 * @throws ApiError if the API fails for another reason.
 */
export async function loadCart(
  api: ApiClient,
  session: CartSession,
): Promise<Cart | null> {
  const cartId = cartIdFrom(session);
  if (!cartId) return null;

  const cart = await api.getCart(cartId);
  if (!cart) session.unset(CART_SESSION_KEY);
  return cart;
}

/**
 * Carries out one cart change from a submitted form.
 *
 * Adding to a visitor without a cart (or whose cart expired) creates one and
 * stores its id in the session. Rule violations from the API (sold out,
 * quantity limit, ...) come back as `error` instead of being thrown, so the
 * page can show them.
 *
 * @param api - Mock API client.
 * @param session - The request's session.
 * @param formData - The submitted form; see `parseCartIntent` for the fields.
 * @returns The updated cart and an error message, if any.
 * @throws ApiError for unexpected failures (API down, 5xx).
 */
export async function performCartAction(
  api: ApiClient,
  session: CartSession,
  formData: FormData,
): Promise<CartActionResult> {
  const intent = parseCartIntent(formData);
  if (!intent) {
    return {cart: null, error: 'That cart request was not understood.'};
  }

  let cartId = cartIdFrom(session);

  try {
    if (intent.type === 'add') {
      const line = {
        merchandiseId: intent.merchandiseId,
        quantity: intent.quantity,
      };
      if (cartId) {
        try {
          return {cart: await api.addCartLines(cartId, [line]), error: null};
        } catch (error) {
          // The stored cart is gone (API restarted): fall through and create one.
          if (!isCode(error, 'CART_NOT_FOUND')) throw error;
          cartId = undefined;
        }
      }
      const cart = await api.createCart([line]);
      session.set(CART_SESSION_KEY, cart.id);
      return {cart, error: null};
    }

    if (!cartId) {
      return {cart: null, error: 'Your cart is empty.'};
    }

    const cart =
      intent.type === 'update'
        ? await api.updateCartLines(cartId, [
            {id: intent.lineId, quantity: intent.quantity},
          ])
        : await api.removeCartLine(cartId, intent.lineId);
    return {cart, error: null};
  } catch (error) {
    if (isCode(error, 'CART_NOT_FOUND')) {
      session.unset(CART_SESSION_KEY);
      return {
        cart: null,
        error: 'Your cart expired. Please add the items again.',
      };
    }
    // A 4xx from the API is a rule the shopper broke: report it, keep the cart.
    if (
      error instanceof ApiError &&
      error.status >= 400 &&
      error.status < 500
    ) {
      return {
        cart: cartId ? await api.getCart(cartId) : null,
        error: error.apiMessage ?? 'That change could not be made.',
      };
    }
    throw error;
  }
}

/**
 * Checks whether an error is an `ApiError` with the given code.
 *
 * @param error - Anything caught.
 * @param code - The API error code, e.g. `"CART_NOT_FOUND"`.
 */
function isCode(error: unknown, code: string): boolean {
  return error instanceof ApiError && error.code === code;
}
