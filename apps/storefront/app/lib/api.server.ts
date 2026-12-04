/**
 * Client for the Node mock API (`apps/api`).
 *
 * This is the only module in the storefront that talks to the API. The
 * `.server.ts` suffix tells React Router to keep it out of the browser bundle,
 * so it can only be used from server code such as route `loader`s.
 */
import type {
  ApiErrorResponse,
  Collection,
  CollectionListResponse,
  CollectionResponse,
  CollectionWithProducts,
  Product,
  ProductListResponse,
  ProductResponse,
} from '@hydrogen-tryout/types';

/**
 * Thrown when the API responds with an unexpected error status, or when it
 * can't be reached at all.
 */
export class ApiError extends Error {
  /**
   * @param message - What went wrong, including the URL that was requested.
   * @param status - HTTP status code, or `0` if no response was received.
   * @param code - The API's machine-readable error code, when it sent one.
   */
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** The methods available on the client returned by `createApiClient`. */
export interface ApiClient {
  /**
   * Lists products in catalogue order.
   *
   * @param options.limit - Maximum number of products to return.
   * @returns The products plus the total catalogue size.
   * @throws ApiError if the request fails.
   */
  getProducts(options?: {limit?: number}): Promise<ProductListResponse>;

  /**
   * Fetches one product by its URL handle.
   *
   * @param handle - The product handle, e.g. `"classic-tee"`.
   * @returns The product, or `null` if the API answers 404.
   * @throws ApiError for any other failure.
   */
  getProduct(handle: string): Promise<Product | null>;

  /**
   * Lists all collections, without their products.
   *
   * @throws ApiError if the request fails.
   */
  getCollections(): Promise<Collection[]>;

  /**
   * Fetches one collection, including its products.
   *
   * @param handle - The collection handle, e.g. `"sale"`.
   * @returns The collection, or `null` if the API answers 404.
   * @throws ApiError for any other failure.
   */
  getCollection(handle: string): Promise<CollectionWithProducts | null>;
}

/**
 * Creates an API client bound to one base URL.
 *
 * @param baseUrl - Where the API runs, normally `context.env.MOCK_API_URL`.
 * @param fetchFn - The `fetch` implementation to use; tests can pass a fake.
 * @returns An `ApiClient`.
 * @throws Error if `baseUrl` is empty, so a missing env var fails loudly.
 *
 * @example
 * const api = createApiClient(context.env.MOCK_API_URL);
 * const product = await api.getProduct(params.handle);
 */
export function createApiClient(
  baseUrl: string | undefined,
  fetchFn: typeof fetch = fetch,
): ApiClient {
  if (!baseUrl) {
    throw new Error(
      'MOCK_API_URL is not set. Add it to apps/storefront/.env (see .env.example).',
    );
  }
  // Drop a trailing slash so `${base}${path}` never produces "//".
  const base = baseUrl.replace(/\/$/, '');

  /**
   * Sends a GET request and parses the JSON body.
   *
   * @param path - API path starting with `/`, e.g. `/api/products`.
   * @param options.allow404 - Return `null` on 404 instead of throwing.
   * @returns The parsed body, or `null` for an allowed 404.
   * @throws ApiError on network failure or any other non-2xx status.
   */
  async function get<T>(
    path: string,
    {allow404 = false}: {allow404?: boolean} = {},
  ): Promise<T | null> {
    const url = `${base}${path}`;

    let response: Response;
    try {
      response = await fetchFn(url, {headers: {Accept: 'application/json'}});
    } catch (cause) {
      // fetch only rejects when no response arrived at all (API down, DNS, ...).
      throw new ApiError(
        `Could not reach the mock API at ${url}: ${String(cause)}`,
        0,
      );
    }

    if (response.status === 404 && allow404) return null;

    if (!response.ok) {
      // Error responses should use the shared ApiErrorResponse shape, but don't
      // rely on it: the body may not be JSON (e.g. a proxy's HTML error page).
      const body = (await response
        .json()
        .catch(() => null)) as ApiErrorResponse | null;
      throw new ApiError(
        `GET ${url} failed with ${response.status}: ${body?.error.message ?? response.statusText}`,
        response.status,
        body?.error.code,
      );
    }

    return (await response.json()) as T;
  }

  return {
    async getProducts({limit} = {}) {
      const query = limit !== undefined ? `?limit=${limit}` : '';
      // Without allow404 a null is impossible; `!` tells TypeScript so.
      return (await get<ProductListResponse>(`/api/products${query}`))!;
    },

    async getProduct(handle) {
      const body = await get<ProductResponse>(
        `/api/products/${encodeURIComponent(handle)}`,
        {allow404: true},
      );
      return body?.product ?? null;
    },

    async getCollections() {
      return (await get<CollectionListResponse>('/api/collections'))!
        .collections;
    },

    async getCollection(handle) {
      const body = await get<CollectionResponse>(
        `/api/collections/${encodeURIComponent(handle)}`,
        {allow404: true},
      );
      return body?.collection ?? null;
    },
  };
}
