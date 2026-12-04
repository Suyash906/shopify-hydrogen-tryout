/**
 * Endpoint tests for the cart API (`/api/carts`). Each test gets an app with
 * its own empty `CartStore`, so tests can't affect each other.
 *
 * Variant ids come from the fixtures in `src/data/products.ts`
 * (`variant-<product #>-<variant #>`):
 * - `variant-1-1`: Classic Tee S / Black, $24
 * - `variant-1-7`: Classic Tee XL / Black, sold out
 * - `variant-2-7`: Everyday Hoodie XL / Grey, $62 (XL surcharge)
 * - `variant-5-1`: Aviator Sunglasses, $95 (on sale from $120)
 */
import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { ApiErrorResponse, Cart, CartResponse } from '@hydrogen-tryout/types';
import { createApp } from '../src/app';
import { CartStore, MAX_LINE_QUANTITY } from '../src/lib/cart-store';

let app: ReturnType<typeof createApp>;

beforeEach(() => {
  app = createApp({ cartStore: new CartStore() });
});

/**
 * Creates a cart through the API.
 *
 * @param lines - Initial lines, if any.
 * @returns The created cart.
 */
async function createCart(
  lines?: { merchandiseId: string; quantity: number }[],
): Promise<Cart> {
  const res = await request(app)
    .post('/api/carts')
    .send(lines ? { lines } : {});
  expect(res.status).toBe(201);
  return (res.body as CartResponse).cart;
}

/**
 * Reads the error code from an error response.
 *
 * @param res - A supertest response.
 * @returns The `error.code` field.
 */
function errorCode(res: request.Response): string {
  return (res.body as ApiErrorResponse).error.code;
}

describe('POST /api/carts', () => {
  it('creates an empty cart', async () => {
    const cart = await createCart();
    expect(cart.id).toEqual(expect.any(String));
    expect(cart.lines).toEqual([]);
    expect(cart.totalQuantity).toBe(0);
    expect(cart.cost.subtotalAmount).toEqual({ amount: '0.00', currencyCode: 'USD' });
  });

  it('creates a cart with lines and computes totals', async () => {
    const cart = await createCart([
      { merchandiseId: 'variant-1-1', quantity: 2 },
      { merchandiseId: 'variant-2-7', quantity: 1 },
    ]);

    expect(cart.totalQuantity).toBe(3);
    // 2 × $24 + $62
    expect(cart.cost.subtotalAmount.amount).toBe('110.00');

    const [tee] = cart.lines;
    expect(tee?.cost.totalAmount.amount).toBe('48.00');
    expect(tee?.merchandise).toMatchObject({
      id: 'variant-1-1',
      title: 'S / Black',
      product: { handle: 'classic-tee', title: 'Classic Tee' },
    });
    // Variants have no own image, so the product image is used.
    expect(tee?.merchandise.image?.url).toContain('classic-tee');
  });

  it('merges repeated variants within one request', async () => {
    const cart = await createCart([
      { merchandiseId: 'variant-1-1', quantity: 1 },
      { merchandiseId: 'variant-1-1', quantity: 2 },
    ]);
    expect(cart.lines).toHaveLength(1);
    expect(cart.lines[0]?.quantity).toBe(3);
  });

  it('keeps sale prices on the merchandise', async () => {
    const cart = await createCart([{ merchandiseId: 'variant-5-1', quantity: 1 }]);
    expect(cart.lines[0]?.merchandise.compareAtPrice?.amount).toBe('120.00');
  });

  it('rejects a malformed body', async () => {
    const res = await request(app).post('/api/carts').send({ lines: 'nope' });
    expect(res.status).toBe(400);
    expect(errorCode(res)).toBe('INVALID_BODY');
  });

  it('rejects invalid JSON with a 400', async () => {
    const res = await request(app)
      .post('/api/carts')
      .set('Content-Type', 'application/json')
      .send('{"lines": [');
    expect(res.status).toBe(400);
    expect(errorCode(res)).toBe('INVALID_JSON');
  });
});

describe('GET /api/carts/:id', () => {
  it('returns an existing cart', async () => {
    const created = await createCart([{ merchandiseId: 'variant-1-1', quantity: 1 }]);
    const res = await request(app).get(`/api/carts/${created.id}`);
    expect(res.status).toBe(200);
    expect((res.body as CartResponse).cart).toEqual(created);
  });

  it('returns 404 for an unknown cart', async () => {
    const res = await request(app).get('/api/carts/does-not-exist');
    expect(res.status).toBe(404);
    expect(errorCode(res)).toBe('CART_NOT_FOUND');
  });
});

describe('POST /api/carts/:id/lines', () => {
  it('adds a new line', async () => {
    const { id } = await createCart();
    const res = await request(app)
      .post(`/api/carts/${id}/lines`)
      .send({ lines: [{ merchandiseId: 'variant-1-1', quantity: 1 }] });

    expect(res.status).toBe(200);
    expect((res.body as CartResponse).cart.totalQuantity).toBe(1);
  });

  it('increases the quantity when the variant is already in the cart', async () => {
    const { id } = await createCart([{ merchandiseId: 'variant-1-1', quantity: 1 }]);
    const res = await request(app)
      .post(`/api/carts/${id}/lines`)
      .send({ lines: [{ merchandiseId: 'variant-1-1', quantity: 2 }] });

    const { cart } = res.body as CartResponse;
    expect(cart.lines).toHaveLength(1);
    expect(cart.lines[0]?.quantity).toBe(3);
  });

  it.each([
    ['a sold-out variant', 'variant-1-7', 1, 'OUT_OF_STOCK'],
    ['an unknown variant', 'variant-999', 1, 'UNKNOWN_MERCHANDISE'],
    ['quantity 0', 'variant-1-1', 0, 'INVALID_QUANTITY'],
    ['a fractional quantity', 'variant-1-1', 1.5, 'INVALID_QUANTITY'],
  ])('rejects %s', async (_label, merchandiseId, quantity, code) => {
    const { id } = await createCart();
    const res = await request(app)
      .post(`/api/carts/${id}/lines`)
      .send({ lines: [{ merchandiseId, quantity }] });
    expect(res.status).toBe(400);
    expect(errorCode(res)).toBe(code);
  });

  it(`refuses to go over ${MAX_LINE_QUANTITY} of one item`, async () => {
    const { id } = await createCart([
      { merchandiseId: 'variant-1-1', quantity: MAX_LINE_QUANTITY },
    ]);
    const res = await request(app)
      .post(`/api/carts/${id}/lines`)
      .send({ lines: [{ merchandiseId: 'variant-1-1', quantity: 1 }] });
    expect(res.status).toBe(400);
    expect(errorCode(res)).toBe('QUANTITY_LIMIT');
  });

  it('changes nothing when any line in the request is invalid', async () => {
    const { id } = await createCart();
    await request(app)
      .post(`/api/carts/${id}/lines`)
      .send({
        lines: [
          { merchandiseId: 'variant-1-1', quantity: 1 },
          { merchandiseId: 'variant-1-7', quantity: 1 }, // sold out
        ],
      });

    const res = await request(app).get(`/api/carts/${id}`);
    expect((res.body as CartResponse).cart.lines).toEqual([]);
  });

  it('requires at least one line', async () => {
    const { id } = await createCart();
    const res = await request(app).post(`/api/carts/${id}/lines`).send({ lines: [] });
    expect(res.status).toBe(400);
    expect(errorCode(res)).toBe('INVALID_BODY');
  });

  it('returns 404 for an unknown cart', async () => {
    const res = await request(app)
      .post('/api/carts/nope/lines')
      .send({ lines: [{ merchandiseId: 'variant-1-1', quantity: 1 }] });
    expect(res.status).toBe(404);
    expect(errorCode(res)).toBe('CART_NOT_FOUND');
  });
});

describe('PATCH /api/carts/:id/lines', () => {
  it('sets a new quantity and recomputes totals', async () => {
    const cart = await createCart([{ merchandiseId: 'variant-1-1', quantity: 1 }]);
    const lineId = cart.lines[0]!.id;

    const res = await request(app)
      .patch(`/api/carts/${cart.id}/lines`)
      .send({ lines: [{ id: lineId, quantity: 4 }] });

    const updated = (res.body as CartResponse).cart;
    expect(updated.lines[0]?.quantity).toBe(4);
    expect(updated.cost.subtotalAmount.amount).toBe('96.00');
  });

  it('removes a line when the quantity is 0', async () => {
    const cart = await createCart([{ merchandiseId: 'variant-1-1', quantity: 1 }]);
    const res = await request(app)
      .patch(`/api/carts/${cart.id}/lines`)
      .send({ lines: [{ id: cart.lines[0]!.id, quantity: 0 }] });
    expect((res.body as CartResponse).cart.lines).toEqual([]);
  });

  it('returns 404 for an unknown line', async () => {
    const { id } = await createCart();
    const res = await request(app)
      .patch(`/api/carts/${id}/lines`)
      .send({ lines: [{ id: 'nope', quantity: 1 }] });
    expect(res.status).toBe(404);
    expect(errorCode(res)).toBe('LINE_NOT_FOUND');
  });

  it('rejects a negative quantity', async () => {
    const cart = await createCart([{ merchandiseId: 'variant-1-1', quantity: 1 }]);
    const res = await request(app)
      .patch(`/api/carts/${cart.id}/lines`)
      .send({ lines: [{ id: cart.lines[0]!.id, quantity: -1 }] });
    expect(res.status).toBe(400);
    expect(errorCode(res)).toBe('INVALID_QUANTITY');
  });
});

describe('DELETE /api/carts/:id/lines/:lineId', () => {
  it('removes the line', async () => {
    const cart = await createCart([
      { merchandiseId: 'variant-1-1', quantity: 1 },
      { merchandiseId: 'variant-5-1', quantity: 1 },
    ]);
    const res = await request(app).delete(
      `/api/carts/${cart.id}/lines/${cart.lines[0]!.id}`,
    );

    const updated = (res.body as CartResponse).cart;
    expect(updated.lines.map((l) => l.merchandise.id)).toEqual(['variant-5-1']);
    expect(updated.totalQuantity).toBe(1);
  });

  it('returns 404 for an unknown line', async () => {
    const { id } = await createCart();
    const res = await request(app).delete(`/api/carts/${id}/lines/nope`);
    expect(res.status).toBe(404);
  });
});
