/**
 * Endpoint tests for the mock API. supertest sends requests straight to the
 * Express app in memory, so no server needs to be running.
 */
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import type {
  ApiErrorResponse,
  CollectionListResponse,
  CollectionResponse,
  ProductListResponse,
  ProductResponse,
} from '@hydrogen-tryout/types';
import { createApp } from '../src/app';

const app = createApp();

describe('GET /api/health', () => {
  it('reports ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('GET /api/products', () => {
  it('lists all products with the total', async () => {
    const res = await request(app).get('/api/products');
    const body = res.body as ProductListResponse;
    expect(res.status).toBe(200);
    expect(body.products).toHaveLength(8);
    expect(body.total).toBe(8);
  });

  it('applies limit but still reports the full total', async () => {
    const res = await request(app).get('/api/products?limit=3');
    const body = res.body as ProductListResponse;
    expect(body.products).toHaveLength(3);
    expect(body.total).toBe(8);
  });

  it.each(['0', '-1', 'abc', '1.5'])('rejects limit=%s with 400', async (limit) => {
    const res = await request(app).get(`/api/products?limit=${limit}`);
    expect(res.status).toBe(400);
    expect((res.body as ApiErrorResponse).error.code).toBe('INVALID_LIMIT');
  });
});

describe('GET /api/products/:handle', () => {
  it('returns the product with generated variants and price range', async () => {
    const res = await request(app).get('/api/products/classic-tee');
    const { product } = res.body as ProductResponse;
    expect(res.status).toBe(200);
    expect(product.title).toBe('Classic Tee');
    // 4 sizes × 2 colours
    expect(product.variants).toHaveLength(8);
    // XL is sold out, the rest are available
    expect(product.variants.filter((v) => !v.availableForSale)).toHaveLength(2);
    expect(product.priceRange.minVariantPrice).toEqual({
      amount: '24.00',
      currencyCode: 'USD',
    });
  });

  it('applies surcharges to the max price', async () => {
    const res = await request(app).get('/api/products/everyday-hoodie');
    const { product } = res.body as ProductResponse;
    expect(product.priceRange.maxVariantPrice.amount).toBe('62.00');
  });

  it('marks a product with no stock as unavailable', async () => {
    const res = await request(app).get('/api/products/enamel-mug');
    expect((res.body as ProductResponse).product.availableForSale).toBe(false);
  });

  it('returns 404 for an unknown handle', async () => {
    const res = await request(app).get('/api/products/does-not-exist');
    expect(res.status).toBe(404);
    expect((res.body as ApiErrorResponse).error.code).toBe('NOT_FOUND');
  });
});

describe('GET /api/collections', () => {
  it('lists collections without products or internal fields', async () => {
    const res = await request(app).get('/api/collections');
    const { collections } = res.body as CollectionListResponse;
    expect(collections.map((c) => c.handle)).toEqual(['apparel', 'sale']);
    expect(collections[0]).not.toHaveProperty('productHandles');
    expect(collections[0]).not.toHaveProperty('products');
  });
});

describe('GET /api/collections/:handle', () => {
  it('returns the collection with its products in order', async () => {
    const res = await request(app).get('/api/collections/sale');
    const { collection } = res.body as CollectionResponse;
    expect(res.status).toBe(200);
    expect(collection.products.map((p) => p.handle)).toEqual([
      'canvas-sneakers',
      'aviator-sunglasses',
    ]);
    expect(collection).not.toHaveProperty('productHandles');
  });

  it('returns 404 for an unknown handle', async () => {
    const res = await request(app).get('/api/collections/nope');
    expect(res.status).toBe(404);
  });
});

describe('unknown routes', () => {
  it('return a JSON 404', async () => {
    const res = await request(app).get('/api/nothing-here');
    expect(res.status).toBe(404);
    expect((res.body as ApiErrorResponse).error.code).toBe('NOT_FOUND');
  });
});
