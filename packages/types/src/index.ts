/**
 * Shared domain types used by both the mock API (`apps/api`) and the storefront
 * (`apps/storefront`).
 *
 * Field names deliberately mirror Shopify's Storefront API (e.g. `handle`,
 * `featuredImage`, `priceRange.minVariantPrice`), so that swapping the mock API
 * for the real Storefront API later needs as few code changes as possible.
 *
 * This file contains types only: no runtime code.
 */

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

/**
 * An ISO 4217 currency code, e.g. `"USD"` or `"EUR"`.
 * Kept as a plain string so new currencies don't require a type change.
 */
export type CurrencyCode = string;

/**
 * A monetary amount in a given currency.
 *
 * Shopify sends amounts as decimal strings (not numbers) to avoid
 * floating-point rounding errors, so we do the same.
 */
export interface Money {
  /** Decimal amount as a string, e.g. `"29.99"`. */
  amount: string;
  /** Currency of the amount, e.g. `"USD"`. */
  currencyCode: CurrencyCode;
}

/** An image hosted at a public URL. */
export interface Image {
  /** Stable identifier of the image. */
  id: string;
  /** Absolute URL of the image file. */
  url: string;
  /** Alternative text for screen readers; `null` when none was provided. */
  altText: string | null;
  /** Intrinsic width in pixels, used to reserve layout space and avoid shifts. */
  width: number;
  /** Intrinsic height in pixels. */
  height: number;
}

/** The lowest and highest prices across all variants of a product. */
export interface PriceRange {
  /** Price of the cheapest variant. Shown as "from $X" on product cards. */
  minVariantPrice: Money;
  /** Price of the most expensive variant. */
  maxVariantPrice: Money;
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

/**
 * One option chosen for a variant, e.g. `{ name: "Size", value: "M" }`.
 */
export interface SelectedOption {
  /** Option name, e.g. `"Size"` or `"Color"`. */
  name: string;
  /** Chosen value for that option, e.g. `"M"` or `"Black"`. */
  value: string;
}

/**
 * A product option and all its possible values,
 * e.g. `{ name: "Size", values: ["S", "M", "L"] }`.
 * Used to render the variant selector on the product page.
 */
export interface ProductOption {
  /** Option name, e.g. `"Size"`. */
  name: string;
  /** Every value the option can take, in display order. */
  values: string[];
}

/**
 * A purchasable version of a product: one specific combination of options
 * (e.g. the Medium / Black T-shirt). Carts hold variants, not products.
 */
export interface ProductVariant {
  /** Stable identifier of the variant. */
  id: string;
  /** Human-readable name, usually the option values joined, e.g. `"M / Black"`. */
  title: string;
  /** Whether the variant can currently be bought (in stock). */
  availableForSale: boolean;
  /** Current selling price. */
  price: Money;
  /** Original price when the variant is on sale; `null` when not discounted. */
  compareAtPrice: Money | null;
  /** The option values that define this variant. */
  selectedOptions: SelectedOption[];
  /** Variant-specific image (e.g. the black colourway); `null` to use the product image. */
  image: Image | null;
}

/** A product as listed in the catalogue and shown on its detail page. */
export interface Product {
  /** Stable identifier of the product. */
  id: string;
  /** URL-friendly unique name used in routes: `/products/:handle`. */
  handle: string;
  /** Display name, e.g. `"Classic Tee"`. */
  title: string;
  /** Plain-text description. */
  description: string;
  /** Brand or manufacturer name. */
  vendor: string;
  /** Whether at least one variant is in stock. */
  availableForSale: boolean;
  /** Main image used on product cards; `null` if the product has no images. */
  featuredImage: Image | null;
  /** All product images, in display order. */
  images: Image[];
  /** Price span across variants. */
  priceRange: PriceRange;
  /** Options (Size, Color, ...) and their possible values. */
  options: ProductOption[];
  /** Every purchasable variant of the product. */
  variants: ProductVariant[];
  /** Free-form tags used for filtering and search. */
  tags: string[];
}

// ---------------------------------------------------------------------------
// Collections
// ---------------------------------------------------------------------------

/**
 * A curated group of products, e.g. "Summer Sale".
 * List endpoints return collections without products (see `CollectionWithProducts`).
 */
export interface Collection {
  /** Stable identifier of the collection. */
  id: string;
  /** URL-friendly unique name used in routes: `/collections/:handle`. */
  handle: string;
  /** Display name. */
  title: string;
  /** Plain-text description. */
  description: string;
  /** Banner image for the collection page; `null` if none. */
  image: Image | null;
}

/** A collection together with the products it contains (detail endpoint). */
export interface CollectionWithProducts extends Collection {
  /** Products in the collection, in merchandising order. */
  products: Product[];
}

// ---------------------------------------------------------------------------
// API response envelopes
// ---------------------------------------------------------------------------

/** Response body of `GET /api/products`. */
export interface ProductListResponse {
  /** The products on this page of results. */
  products: Product[];
  /** Total number of products available (before `limit` was applied). */
  total: number;
}

/** Response body of `GET /api/products/:handle`. */
export interface ProductResponse {
  /** The requested product. */
  product: Product;
}

/** Response body of `GET /api/collections`. */
export interface CollectionListResponse {
  /** All collections, without their products. */
  collections: Collection[];
}

/** Response body of `GET /api/collections/:handle`. */
export interface CollectionResponse {
  /** The requested collection, including its products. */
  collection: CollectionWithProducts;
}

/** Response body of `GET /api/health`. */
export interface HealthResponse {
  /** Always `"ok"` when the API is up. */
  status: 'ok';
}

/**
 * Body returned with any non-2xx response (404, 400, 500, ...).
 * Lets the storefront show a useful message instead of a generic error.
 */
export interface ApiErrorResponse {
  error: {
    /** Machine-readable error code, e.g. `"NOT_FOUND"`. */
    code: string;
    /** Human-readable explanation, safe to show in logs. */
    message: string;
  };
}

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------

/**
 * What a cart line points at: one product variant, plus the product fields
 * needed to display it (so the cart UI doesn't need a second request).
 * Mirrors Shopify's `CartLine.merchandise`.
 */
export interface CartMerchandise {
  /** The variant's id, the same as `ProductVariant.id`. */
  id: string;
  /** Variant name, e.g. `"M / Black"`; `"Default"` for single-variant products. */
  title: string;
  /** Current unit price. */
  price: Money;
  /** Original unit price when on sale; `null` otherwise. */
  compareAtPrice: Money | null;
  /** Whether the variant can still be bought. */
  availableForSale: boolean;
  /** Option values that define the variant, e.g. Size M, Color Black. */
  selectedOptions: SelectedOption[];
  /** Variant image, falling back to the product's featured image; `null` if neither exists. */
  image: Image | null;
  /** The parent product, for the title and the link back to its page. */
  product: Pick<Product, 'id' | 'handle' | 'title'>;
}

/** One row in the cart: a variant and how many of it. */
export interface CartLine {
  /** Stable id of the line, used to update or remove it. */
  id: string;
  /** Number of units, at least 1. */
  quantity: number;
  /** The variant this line is for. */
  merchandise: CartMerchandise;
  /** Line totals. */
  cost: {
    /** `merchandise.price × quantity`. */
    totalAmount: Money;
  };
}

/**
 * A shopping cart. Lives on the API server; the storefront only stores its `id`
 * (in the session cookie).
 */
export interface Cart {
  /** Unique cart id. */
  id: string;
  /** Lines in the order they were first added. */
  lines: CartLine[];
  /** Sum of all line quantities; shown in the header's cart badge. */
  totalQuantity: number;
  /** Cart totals. */
  cost: {
    /** Sum of all line totals. Taxes and shipping aren't modelled. */
    subtotalAmount: Money;
  };
  /** ISO 8601 timestamp of the last change. */
  updatedAt: string;
}

/** A variant and quantity to add to a cart. */
export interface CartLineInput {
  /** Variant id (`ProductVariant.id`). */
  merchandiseId: string;
  /** Units to add, at least 1. */
  quantity: number;
}

/** A new quantity for an existing cart line. */
export interface CartLineUpdateInput {
  /** The line's id (`CartLine.id`). */
  id: string;
  /** New quantity; `0` removes the line. */
  quantity: number;
}

/** Request body of `POST /api/carts`. */
export interface CartCreateRequest {
  /** Lines to start the cart with; omit for an empty cart. */
  lines?: CartLineInput[];
}

/** Request body of `POST /api/carts/:id/lines`. */
export interface CartLinesAddRequest {
  /** Lines to add. Adding a variant already in the cart increases its quantity. */
  lines: CartLineInput[];
}

/** Request body of `PATCH /api/carts/:id/lines`. */
export interface CartLinesUpdateRequest {
  /** New quantities for existing lines. */
  lines: CartLineUpdateInput[];
}

/** Response body of every cart endpoint. */
export interface CartResponse {
  /** The cart after the request was applied. */
  cart: Cart;
}
