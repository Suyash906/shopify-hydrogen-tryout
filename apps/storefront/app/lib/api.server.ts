/**
 * Client for the Node mock API (`apps/api`).
 *
 * This is the only module in the storefront that talks to the API. The
 * `.server.ts` suffix tells React Router to keep it out of the browser bundle,
 * so it can only be used from server code such as route `loader`s.
 */
import type {
  ApiErrorResponse,
  Cart,
  CartLineInput,
  CartLineUpdateInput,
  CartResponse,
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
   * @param apiMessage - The API's human-readable message, when it sent one.
   *   Safe to show to shoppers (e.g. "Classic Tee (XL / Black) is sold out.").
   */
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly apiMessage?: string,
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

  /**
   * Fetches a cart.
   *
   * @param cartId - The cart's id, as stored in the session.
   * @returns The cart, or `null` if it no longer exists (e.g. the API restarted).
   * @throws ApiError for any other failure.
   */
  getCart(cartId: string): Promise<Cart | null>;

  /**
   * Creates a cart.
   *
   * @param lines - Lines to start with; omit for an empty cart.
   * @returns The new cart.
   * @throws ApiError, e.g. code `OUT_OF_STOCK`.
   */
  createCart(lines?: CartLineInput[]): Promise<Cart>;

  /**
   * Adds lines to a cart, merging variants that are already in it.
   *
   * @param cartId - The cart's id.
   * @param lines - Variants and quantities to add.
   * @returns The updated cart.
   * @throws ApiError, e.g. code `CART_NOT_FOUND`, `OUT_OF_STOCK`, `QUANTITY_LIMIT`.
   */
  addCartLines(cartId: string, lines: CartLineInput[]): Promise<Cart>;

  /**
   * Sets line quantities; quantity `0` removes a line.
   *
   * @param cartId - The cart's id.
   * @param lines - Line ids and new quantities.
   * @returns The updated cart.
   * @throws ApiError, e.g. code `LINE_NOT_FOUND`, `INVALID_QUANTITY`.
   */
  updateCartLines(cartId: string, lines: CartLineUpdateInput[]): Promise<Cart>;

  /**
   * Removes one line from a cart.
   *
   * @param cartId - The cart's id.
   * @param lineId - The line to remove.
   * @returns The updated cart.
   * @throws ApiError, e.g. code `LINE_NOT_FOUND`.
   */
  removeCartLine(cartId: string, lineId: string): Promise<Cart>;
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
   * Sends a request and parses the JSON response body.
   *
   * @param path - API path starting with `/`, e.g. `/api/products`.
   * @param options.method - HTTP method; defaults to `GET`.
   * @param options.body - Sent as JSON for non-GET requests.
   * @param options.allow404 - Return `null` on 404 instead of throwing.
   * @returns The parsed body, or `null` for an allowed 404.
   * @throws ApiError on network failure or any other non-2xx status.
   */
  async function request<T>(
    path: string,
    {
      method = 'GET',
      body,
      allow404 = false,
    }: {method?: string; body?: unknown; allow404?: boolean} = {},
  ): Promise<T | null> {
    const url = `${base}${path}`;
    const init: RequestInit =
      method === 'GET'
        ? {headers: {Accept: 'application/json'}}
        : {
            method,
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
            },
            body: body === undefined ? undefined : JSON.stringify(body),
          };

    let response: Response;
    try {
      response = await fetchFn(url, init);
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
      const errorBody = (await response
        .json()
        .catch(() => null)) as ApiErrorResponse | null;
      throw new ApiError(
        `${method} ${url} failed with ${response.status}: ${errorBody?.error.message ?? response.statusText}`,
        response.status,
        errorBody?.error.code,
        errorBody?.error.message,
      );
    }

    return (await response.json()) as T;
  }

  /**
   * Sends a cart request whose success response is always a `CartResponse`.
   *
   * @param path - Cart API path.
   * @param method - HTTP method.
   * @param body - JSON body, if any.
   * @returns The cart from the response.
   */
  async function cartRequest(
    path: string,
    method: string,
    body?: unknown,
  ): Promise<Cart> {
    // Without allow404 a null is impossible; `!` tells TypeScript so.
    return (await request<CartResponse>(path, {method, body}))!.cart;
  }

  /**
   * Builds a cart URL with each id URL-encoded.
   *
   * @param cartId - The cart's id.
   * @param rest - Extra path, e.g. `/lines`.
   */
  const cartPath = (cartId: string, rest = '') =>
    `/api/carts/${encodeURIComponent(cartId)}${rest}`;

  return {
    async getProducts({limit} = {}) {
      const query = limit !== undefined ? `?limit=${limit}` : '';
      // Without allow404 a null is impossible; `!` tells TypeScript so.
      return (await request<ProductListResponse>(`/api/products${query}`))!;
    },

    async getProduct(handle) {
      const body = await request<ProductResponse>(
        `/api/products/${encodeURIComponent(handle)}`,
        {allow404: true},
      );
      return body?.product ?? null;
    },

    async getCollections() {
      return (await request<CollectionListResponse>('/api/collections'))!
        .collections;
    },

    async getCollection(handle) {
      const body = await request<CollectionResponse>(
        `/api/collections/${encodeURIComponent(handle)}`,
        {allow404: true},
      );
      return body?.collection ?? null;
    },

    async getCart(cartId) {
      const body = await request<CartResponse>(cartPath(cartId), {
        allow404: true,
      });
      return body?.cart ?? null;
    },

    createCart(lines) {
      return cartRequest('/api/carts', 'POST', lines ? {lines} : {});
    },

    addCartLines(cartId, lines) {
      return cartRequest(cartPath(cartId, '/lines'), 'POST', {lines});
    },

    updateCartLines(cartId, lines) {
      return cartRequest(cartPath(cartId, '/lines'), 'PATCH', {lines});
    },

    removeCartLine(cartId, lineId) {
      return cartRequest(
        cartPath(cartId, `/lines/${encodeURIComponent(lineId)}`),
        'DELETE',
      );
    },
  };
}
