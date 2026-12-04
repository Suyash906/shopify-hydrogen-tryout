/**
 * Routes: `/api/collections`, the collection list and collection detail endpoints.
 */
import { Router } from 'express';
import type {
  Collection,
  CollectionListResponse,
  CollectionResponse,
  Product,
} from '@hydrogen-tryout/types';
import { collections, type CollectionRecord } from '../data/collections';
import { products } from '../data/products';
import { sendError } from '../lib/errors';

/** Express router mounted at `/api/collections`. */
export const collectionsRouter = Router();

/**
 * Removes the internal `productHandles` field so only the public `Collection`
 * shape is sent to clients.
 *
 * @param record - A collection as stored in the fixtures.
 * @returns The same collection without `productHandles`.
 */
function toCollection({
  productHandles: _productHandles,
  ...rest
}: CollectionRecord): Collection {
  return rest;
}

/**
 * GET /api/collections
 *
 * Lists all collections, without their products.
 */
collectionsRouter.get('/', (_req, res) => {
  const body: CollectionListResponse = { collections: collections.map(toCollection) };
  res.json(body);
});

/**
 * GET /api/collections/:handle
 *
 * Returns one collection together with its products, in the collection's order.
 * Handles that don't match a product are skipped.
 *
 * Responds 404 `NOT_FOUND` when no collection has that handle.
 */
collectionsRouter.get('/:handle', (req, res) => {
  const record = collections.find((c) => c.handle === req.params.handle);

  if (!record) {
    sendError(res, 404, 'NOT_FOUND', `No collection with handle "${req.params.handle}".`);
    return;
  }

  const collectionProducts = record.productHandles
    .map((handle) => products.find((p) => p.handle === handle))
    .filter((p): p is Product => p !== undefined);

  const body: CollectionResponse = {
    collection: { ...toCollection(record), products: collectionProducts },
  };
  res.json(body);
});
