/**
 * Routes: `/api/carts`, creating carts and changing their lines.
 * The rules (stock, quantity limits, merging) live in `lib/cart-store.ts`;
 * these handlers only validate the request shape and translate errors.
 */
import { Router, type Response } from 'express';
import type {
  CartLineInput,
  CartLineUpdateInput,
  CartResponse,
  Cart,
} from '@hydrogen-tryout/types';
import { CartError, type CartStore } from '../lib/cart-store';
import { sendError } from '../lib/errors';

/**
 * Reads `body.lines` and checks that it's an array of objects with the given
 * string/number fields. Values are checked in depth by the cart store.
 *
 * @param body - The parsed JSON request body.
 * @param idField - `"merchandiseId"` (add) or `"id"` (update).
 * @param required - Whether a missing `lines` is an error (vs. an empty list).
 * @returns The lines.
 * @throws CartError `INVALID_BODY` when the shape is wrong.
 */
function readLines<T extends CartLineInput | CartLineUpdateInput>(
  body: unknown,
  idField: 'merchandiseId' | 'id',
  required: boolean,
): T[] {
  const lines = (body as { lines?: unknown } | undefined)?.lines;
  if (lines === undefined && !required) return [];

  const valid =
    Array.isArray(lines) &&
    (lines.length > 0 || !required) &&
    lines.every(
      (line: unknown) =>
        typeof line === 'object' &&
        line !== null &&
        typeof (line as Record<string, unknown>)[idField] === 'string' &&
        typeof (line as Record<string, unknown>).quantity === 'number',
    );
  if (!valid) {
    throw new CartError(
      400,
      'INVALID_BODY',
      `Expected "lines": a${required ? ' non-empty' : 'n'} array of { ${idField}: string, quantity: number }.`,
    );
  }
  return lines as T[];
}

/**
 * Runs a cart operation and sends its result, or the matching error response.
 *
 * @param res - Express response.
 * @param status - Status for success (201 for create, 200 otherwise).
 * @param operation - The cart-store call to run.
 */
function respond(res: Response, status: number, operation: () => Cart): void {
  try {
    const body: CartResponse = { cart: operation() };
    res.status(status).json(body);
  } catch (error) {
    if (error instanceof CartError) {
      sendError(res, error.status, error.code, error.message);
      return;
    }
    throw error; // Unexpected: let the app's error handler log it and send a 500.
  }
}

/**
 * Creates the router for `/api/carts`.
 *
 * @param store - Where carts are kept. The app passes the shared store; tests
 *   pass a fresh one so they don't affect each other.
 * @returns An Express router.
 */
export function createCartsRouter(store: CartStore): Router {
  const router = Router();

  /**
   * POST /api/carts, body: `CartCreateRequest` (optional).
   * Creates a cart; responds 201 with it.
   */
  router.post('/', (req, res) => {
    respond(res, 201, () =>
      store.create(readLines<CartLineInput>(req.body, 'merchandiseId', false)),
    );
  });

  /**
   * GET /api/carts/:id
   * Returns the cart, or 404 `CART_NOT_FOUND`.
   */
  router.get('/:id', (req, res) => {
    const cart = store.get(req.params.id);
    if (!cart) {
      sendError(res, 404, 'CART_NOT_FOUND', `No cart with id "${req.params.id}".`);
      return;
    }
    const body: CartResponse = { cart };
    res.json(body);
  });

  /**
   * POST /api/carts/:id/lines, body: `CartLinesAddRequest`.
   * Adds lines (merging repeated variants).
   */
  router.post('/:id/lines', (req, res) => {
    respond(res, 200, () =>
      store.addLines(
        req.params.id,
        readLines<CartLineInput>(req.body, 'merchandiseId', true),
      ),
    );
  });

  /**
   * PATCH /api/carts/:id/lines, body: `CartLinesUpdateRequest`.
   * Sets line quantities; quantity 0 removes a line.
   */
  router.patch('/:id/lines', (req, res) => {
    respond(res, 200, () =>
      store.updateLines(
        req.params.id,
        readLines<CartLineUpdateInput>(req.body, 'id', true),
      ),
    );
  });

  /**
   * DELETE /api/carts/:id/lines/:lineId
   * Removes one line.
   */
  router.delete('/:id/lines/:lineId', (req, res) => {
    respond(res, 200, () => store.removeLine(req.params.id, req.params.lineId));
  });

  return router;
}
