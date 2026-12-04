/**
 * @jest-environment node
 *
 * Unit tests for `app/lib/cart.server.ts`, using a fake API client and an
 * in-memory session. Runs in Node (not jsdom) like the other server tests.
 */
import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import type {Cart} from '@hydrogen-tryout/types';
import {ApiError, type ApiClient} from '~/lib/api.server';
import {
  CART_SESSION_KEY,
  loadCart,
  performCartAction,
  type CartSession,
} from '~/lib/cart.server';
import {usd} from './fixtures';

/**
 * A minimal cart.
 *
 * @param id - Cart id.
 * @returns An empty `Cart`.
 */
function cart(id: string): Cart {
  return {
    id,
    lines: [],
    totalQuantity: 0,
    cost: {subtotalAmount: usd('0.00')},
    updatedAt: '',
  };
}

/** A session backed by a `Map`, recording what the code under test stores. */
class FakeSession implements CartSession {
  readonly values = new Map<string, unknown>();
  get(key: string) {
    return this.values.get(key);
  }
  set(key: string, value: string) {
    this.values.set(key, value);
  }
  unset(key: string) {
    this.values.delete(key);
  }
}

/**
 * Builds an `ApiClient` whose cart methods are Jest mocks. Catalogue methods
 * throw, since the cart code must never call them.
 *
 * @returns The fake client.
 */
function fakeApi() {
  const notUsed = () => {
    throw new Error('not used in cart tests');
  };
  return {
    getProducts: notUsed,
    getProduct: notUsed,
    getCollections: notUsed,
    getCollection: notUsed,
    getCart: jest.fn<ApiClient['getCart']>(),
    createCart: jest.fn<ApiClient['createCart']>(),
    addCartLines: jest.fn<ApiClient['addCartLines']>(),
    updateCartLines: jest.fn<ApiClient['updateCartLines']>(),
    removeCartLine: jest.fn<ApiClient['removeCartLine']>(),
  } satisfies ApiClient;
}

/**
 * Builds `FormData` from plain fields.
 *
 * @param fields - Field names and values.
 */
function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

/**
 * An `ApiError` like the client throws for an API error response.
 *
 * @param status - HTTP status.
 * @param code - API error code.
 * @param apiMessage - The API's human-readable message.
 */
function apiError(status: number, code: string, apiMessage = code) {
  return new ApiError(`failed with ${status}`, status, code, apiMessage);
}

let api: ReturnType<typeof fakeApi>;
let session: FakeSession;

beforeEach(() => {
  api = fakeApi();
  session = new FakeSession();
});

describe('loadCart', () => {
  it('returns null without calling the API when there is no cart id', async () => {
    expect(await loadCart(api, session)).toBeNull();
    expect(api.getCart).not.toHaveBeenCalled();
  });

  it('returns the cart for the stored id', async () => {
    session.set(CART_SESSION_KEY, 'c1');
    api.getCart.mockResolvedValue(cart('c1'));

    expect(await loadCart(api, session)).toEqual(cart('c1'));
    expect(api.getCart).toHaveBeenCalledWith('c1');
  });

  it('forgets a stale cart id', async () => {
    session.set(CART_SESSION_KEY, 'gone');
    api.getCart.mockResolvedValue(null);

    expect(await loadCart(api, session)).toBeNull();
    expect(session.values.has(CART_SESSION_KEY)).toBe(false);
  });
});

describe('performCartAction', () => {
  describe('add', () => {
    const addForm = () =>
      form({intent: 'add', merchandiseId: 'v1', quantity: '2'});

    it('creates a cart and stores its id when there is none', async () => {
      api.createCart.mockResolvedValue(cart('new'));

      const result = await performCartAction(api, session, addForm());

      expect(api.createCart).toHaveBeenCalledWith([
        {merchandiseId: 'v1', quantity: 2},
      ]);
      expect(result).toEqual({cart: cart('new'), error: null});
      expect(session.get(CART_SESSION_KEY)).toBe('new');
    });

    it('adds to the existing cart', async () => {
      session.set(CART_SESSION_KEY, 'c1');
      api.addCartLines.mockResolvedValue(cart('c1'));

      await performCartAction(api, session, addForm());

      expect(api.addCartLines).toHaveBeenCalledWith('c1', [
        {merchandiseId: 'v1', quantity: 2},
      ]);
      expect(api.createCart).not.toHaveBeenCalled();
    });

    it('creates a new cart when the stored one has expired', async () => {
      session.set(CART_SESSION_KEY, 'gone');
      api.addCartLines.mockRejectedValue(apiError(404, 'CART_NOT_FOUND'));
      api.createCart.mockResolvedValue(cart('new'));

      const result = await performCartAction(api, session, addForm());

      expect(result.cart?.id).toBe('new');
      expect(session.get(CART_SESSION_KEY)).toBe('new');
    });

    it("returns the API's message when the variant is sold out", async () => {
      session.set(CART_SESSION_KEY, 'c1');
      api.addCartLines.mockRejectedValue(
        apiError(400, 'OUT_OF_STOCK', '"Tee (XL)" is sold out.'),
      );
      api.getCart.mockResolvedValue(cart('c1'));

      const result = await performCartAction(api, session, addForm());

      expect(result).toEqual({
        cart: cart('c1'),
        error: '"Tee (XL)" is sold out.',
      });
    });
  });

  describe('update and remove', () => {
    it('updates a line quantity', async () => {
      session.set(CART_SESSION_KEY, 'c1');
      api.updateCartLines.mockResolvedValue(cart('c1'));

      await performCartAction(
        api,
        session,
        form({intent: 'update', lineId: 'l1', quantity: '3'}),
      );

      expect(api.updateCartLines).toHaveBeenCalledWith('c1', [
        {id: 'l1', quantity: 3},
      ]);
    });

    it('removes a line', async () => {
      session.set(CART_SESSION_KEY, 'c1');
      api.removeCartLine.mockResolvedValue(cart('c1'));

      await performCartAction(
        api,
        session,
        form({intent: 'remove', lineId: 'l1'}),
      );

      expect(api.removeCartLine).toHaveBeenCalledWith('c1', 'l1');
    });

    it('reports an empty cart when there is no cart id', async () => {
      const result = await performCartAction(
        api,
        session,
        form({intent: 'remove', lineId: 'l1'}),
      );
      expect(result).toEqual({cart: null, error: 'Your cart is empty.'});
    });

    it('clears an expired cart id and says so', async () => {
      session.set(CART_SESSION_KEY, 'gone');
      api.removeCartLine.mockRejectedValue(apiError(404, 'CART_NOT_FOUND'));

      const result = await performCartAction(
        api,
        session,
        form({intent: 'remove', lineId: 'l1'}),
      );

      expect(result.error).toContain('expired');
      expect(session.values.has(CART_SESSION_KEY)).toBe(false);
    });
  });

  it('rejects a malformed form without calling the API', async () => {
    const result = await performCartAction(
      api,
      session,
      form({intent: 'nope'}),
    );
    expect(result.error).toBeTruthy();
    expect(api.createCart).not.toHaveBeenCalled();
  });

  it('rethrows unexpected failures such as the API being down', async () => {
    session.set(CART_SESSION_KEY, 'c1');
    api.addCartLines.mockRejectedValue(new ApiError('down', 0));

    await expect(
      performCartAction(
        api,
        session,
        form({intent: 'add', merchandiseId: 'v1'}),
      ),
    ).rejects.toThrow('down');
  });
});
