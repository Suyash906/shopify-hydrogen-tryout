/**
 * @jest-environment node
 *
 * Unit tests for `app/lib/api.server.ts`, the storefront's client for the mock
 * API. A fake `fetch` (a Jest mock) is passed to `createApiClient`, so no real
 * HTTP requests are made and each test controls exactly what the "API" answers.
 *
 * The docblock above switches this file from jsdom to Jest's Node environment:
 * this is server-only code, and Node provides the `Response` class we use to
 * build fake replies (jsdom doesn't).
 */
import {describe, expect, it, jest} from '@jest/globals';
import type {
  ApiErrorResponse,
  CollectionWithProducts,
  ProductListResponse,
} from '@hydrogen-tryout/types';
import {ApiError, createApiClient} from '~/lib/api.server';
import {makeProduct} from './fixtures';

const BASE_URL = 'http://api.test';

/**
 * Builds a fetch `Response` with a JSON body, like the mock API sends.
 *
 * @param body - Value to serialise as JSON.
 * @param status - HTTP status code; defaults to 200.
 * @returns A `Response`.
 */
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {'Content-Type': 'application/json'},
  });
}

/**
 * Creates a fake `fetch` that always resolves with the given response, plus
 * an API client wired to it.
 *
 * @param response - What every request should get back.
 * @returns The client, and the mock so tests can inspect the requested URLs.
 */
function clientReturning(response: Response) {
  const fetchMock = jest.fn<typeof fetch>().mockResolvedValue(response);
  return {api: createApiClient(BASE_URL, fetchMock), fetchMock};
}

/**
 * Catches the error a promise rejects with, so tests can check its fields.
 *
 * @param promise - A promise expected to reject.
 * @returns The rejection reason.
 * @throws Error if the promise resolves instead.
 */
async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected the promise to reject, but it resolved.');
}

describe('createApiClient', () => {
  it('throws when the base URL is missing or empty', () => {
    expect(() => createApiClient(undefined)).toThrow('MOCK_API_URL is not set');
    expect(() => createApiClient('')).toThrow('MOCK_API_URL is not set');
  });

  it('drops a trailing slash from the base URL', async () => {
    const fetchMock = jest
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({products: [], total: 0}));
    const api = createApiClient(`${BASE_URL}/`, fetchMock);

    await api.getProducts();

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}/api/products`,
      expect.anything(),
    );
  });

  it('asks the API for JSON', async () => {
    const {api, fetchMock} = clientReturning(
      jsonResponse({products: [], total: 0}),
    );

    await api.getProducts();

    expect(fetchMock).toHaveBeenCalledWith(expect.any(String), {
      headers: {Accept: 'application/json'},
    });
  });
});

describe('getProducts', () => {
  const body: ProductListResponse = {products: [makeProduct()], total: 12};

  it('requests all products when no limit is given', async () => {
    const {api, fetchMock} = clientReturning(jsonResponse(body));

    await expect(api.getProducts()).resolves.toEqual(body);
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE_URL}/api/products`);
  });

  it('passes the limit as a query parameter', async () => {
    const {api, fetchMock} = clientReturning(jsonResponse(body));

    await api.getProducts({limit: 4});

    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE_URL}/api/products?limit=4`);
  });
});

describe('getProduct', () => {
  it('returns the product from the response envelope', async () => {
    const product = makeProduct();
    const {api} = clientReturning(jsonResponse({product}));

    await expect(api.getProduct('classic-tee')).resolves.toEqual(product);
  });

  it('returns null when the API answers 404', async () => {
    const notFound: ApiErrorResponse = {
      error: {code: 'NOT_FOUND', message: 'No product with that handle'},
    };
    const {api} = clientReturning(jsonResponse(notFound, 404));

    await expect(api.getProduct('missing')).resolves.toBeNull();
  });

  it('URL-encodes the handle', async () => {
    const {api, fetchMock} = clientReturning(
      jsonResponse({product: makeProduct()}),
    );

    await api.getProduct('tee/with spaces?');

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${BASE_URL}/api/products/tee%2Fwith%20spaces%3F`,
    );
  });
});

describe('getCollection', () => {
  it('returns the collection with its products', async () => {
    const collection: CollectionWithProducts = {
      id: 'collection-sale',
      handle: 'sale',
      title: 'Sale',
      description: 'Discounted items.',
      image: null,
      products: [makeProduct()],
    };
    const {api, fetchMock} = clientReturning(jsonResponse({collection}));

    await expect(api.getCollection('sale')).resolves.toEqual(collection);
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE_URL}/api/collections/sale`);
  });

  it('returns null when the API answers 404', async () => {
    const {api} = clientReturning(
      jsonResponse({error: {code: 'NOT_FOUND', message: 'Nope'}}, 404),
    );

    await expect(api.getCollection('missing')).resolves.toBeNull();
  });

  it('URL-encodes the handle', async () => {
    const {api, fetchMock} = clientReturning(jsonResponse({}, 404));

    await api.getCollection('summer & sale');

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${BASE_URL}/api/collections/summer%20%26%20sale`,
    );
  });
});

describe('getCollections', () => {
  it('unwraps the collections array', async () => {
    const collections = [
      {
        id: 'collection-sale',
        handle: 'sale',
        title: 'Sale',
        description: '',
        image: null,
      },
    ];
    const {api} = clientReturning(jsonResponse({collections}));

    await expect(api.getCollections()).resolves.toEqual(collections);
  });
});

describe('error handling', () => {
  it('throws ApiError with the status and code from the JSON error body', async () => {
    const body: ApiErrorResponse = {
      error: {code: 'INTERNAL_ERROR', message: 'Database exploded'},
    };
    const {api} = clientReturning(jsonResponse(body, 500));

    const error = await rejectionOf(api.getProduct('classic-tee'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      name: 'ApiError',
      status: 500,
      code: 'INTERNAL_ERROR',
    });
    expect((error as ApiError).message).toContain('Database exploded');
  });

  it('throws on a 404 from an endpoint that does not allow it', async () => {
    const {api} = clientReturning(
      jsonResponse({error: {code: 'NOT_FOUND', message: 'Gone'}}, 404),
    );

    await expect(api.getProducts()).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    });
  });

  it('still throws ApiError when the error body is not JSON', async () => {
    const {api} = clientReturning(
      new Response('<html>Bad Gateway</html>', {
        status: 502,
        statusText: 'Bad Gateway',
      }),
    );

    const error = await rejectionOf(api.getProducts());

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({status: 502, code: undefined});
    expect((error as ApiError).message).toContain('Bad Gateway');
  });

  it('throws ApiError with status 0 when fetch rejects (API unreachable)', async () => {
    const fetchMock = jest
      .fn<typeof fetch>()
      .mockRejectedValue(new TypeError('fetch failed'));
    const api = createApiClient(BASE_URL, fetchMock);

    const error = await rejectionOf(api.getProducts());

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({status: 0});
    expect((error as ApiError).message).toContain('Could not reach');
  });
});
