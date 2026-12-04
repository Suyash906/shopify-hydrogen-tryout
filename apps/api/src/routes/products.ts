/**
 * Routes: `/api/products`, the product list and product detail endpoints.
 */
import { Router } from 'express';
import type { ProductListResponse, ProductResponse } from '@hydrogen-tryout/types';
import { products } from '../data/products';
import { sendError } from '../lib/errors';

/** Express router mounted at `/api/products`. */
export const productsRouter = Router();

/**
 * GET /api/products?limit=N
 *
 * Lists products in catalogue order. The optional `limit` must be a positive
 * integer. `total` in the response is always the full catalogue size, so the
 * client can tell whether more products exist.
 *
 * Responds 400 `INVALID_LIMIT` when `limit` is present but not a positive integer.
 */
productsRouter.get('/', (req, res) => {
  const rawLimit = req.query.limit;
  let limit = products.length;

  if (rawLimit !== undefined) {
    const parsed = Number(rawLimit);
    if (!Number.isInteger(parsed) || parsed < 1) {
      sendError(res, 400, 'INVALID_LIMIT', '`limit` must be a positive integer.');
      return;
    }
    limit = parsed;
  }

  const body: ProductListResponse = {
    products: products.slice(0, limit),
    total: products.length,
  };
  res.json(body);
});

/**
 * GET /api/products/:handle
 *
 * Returns one product by its URL handle.
 *
 * Responds 404 `NOT_FOUND` when no product has that handle.
 */
productsRouter.get('/:handle', (req, res) => {
  const product = products.find((p) => p.handle === req.params.handle);

  if (!product) {
    sendError(res, 404, 'NOT_FOUND', `No product with handle "${req.params.handle}".`);
    return;
  }

  const body: ProductResponse = { product };
  res.json(body);
});
