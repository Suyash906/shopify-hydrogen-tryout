/**
 * In-memory cart storage and cart business rules.
 *
 * Carts live in a `Map` inside the API process, so they disappear when the
 * server restarts (including `tsx watch` reloads). That's fine for a mock; a
 * real backend would use a database. Each stored cart only keeps variant ids
 * and quantities; prices and product details are looked up from the catalogue
 * whenever a cart is returned, so they're never stale.
 */
import { randomUUID } from 'node:crypto';
import type {
  Cart,
  CartLine,
  CartLineInput,
  CartLineUpdateInput,
  Money,
  Product,
  ProductVariant,
} from '@hydrogen-tryout/types';
import { products } from '../data/products';

/** Highest quantity allowed on a single cart line. */
export const MAX_LINE_QUANTITY = 99;

/** A cart line as stored: just the variant and the quantity. */
interface StoredLine {
  id: string;
  variantId: string;
  quantity: number;
}

/** A cart as stored. Converted to the public `Cart` shape by `toCart`. */
interface StoredCart {
  id: string;
  lines: StoredLine[];
  updatedAt: string;
}

/**
 * A rule violation (bad quantity, unknown variant, ...). Routes turn it into
 * an `ApiErrorResponse` with the given status and code.
 */
export class CartError extends Error {
  /**
   * @param status - HTTP status to respond with, e.g. 400 or 404.
   * @param code - Machine-readable code, e.g. `"OUT_OF_STOCK"`.
   * @param message - Human-readable explanation.
   */
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'CartError';
  }
}

/** Every variant in the catalogue, indexed by id, with its parent product. */
const variantIndex = new Map<string, { product: Product; variant: ProductVariant }>(
  products.flatMap((product) =>
    product.variants.map((variant) => [variant.id, { product, variant }] as const),
  ),
);

/**
 * Converts a decimal-string amount to whole cents, so totals are added as
 * integers and avoid floating-point errors (0.1 + 0.2 !== 0.3).
 *
 * @param money - e.g. `{ amount: "24.99", ... }`.
 * @returns e.g. `2499`.
 */
function toCents(money: Money): number {
  return Math.round(Number(money.amount) * 100);
}

/**
 * Builds a `Money` value from cents.
 *
 * @param cents - Whole cents, e.g. `2499`.
 * @param currencyCode - Currency of the amount.
 * @returns e.g. `{ amount: "24.99", currencyCode }`.
 */
function fromCents(cents: number, currencyCode: string): Money {
  return { amount: (cents / 100).toFixed(2), currencyCode };
}

/**
 * Checks that a quantity is a whole number within the allowed range.
 *
 * @param quantity - The value from the request body.
 * @param min - Smallest allowed value (1 when adding, 0 when updating).
 * @throws CartError `INVALID_QUANTITY` when out of range or not an integer.
 */
function assertQuantity(quantity: unknown, min: number): asserts quantity is number {
  if (
    typeof quantity !== 'number' ||
    !Number.isInteger(quantity) ||
    quantity < min ||
    quantity > MAX_LINE_QUANTITY
  ) {
    throw new CartError(
      400,
      'INVALID_QUANTITY',
      `Quantity must be a whole number from ${min} to ${MAX_LINE_QUANTITY}.`,
    );
  }
}

/**
 * Looks up a purchasable variant.
 *
 * @param variantId - The `merchandiseId` from the request.
 * @returns The variant and its product.
 * @throws CartError `UNKNOWN_MERCHANDISE` if no such variant exists, or
 *   `OUT_OF_STOCK` if it can't be bought.
 */
function findPurchasableVariant(variantId: string) {
  const entry = variantIndex.get(variantId);
  if (!entry) {
    throw new CartError(400, 'UNKNOWN_MERCHANDISE', `No variant with id "${variantId}".`);
  }
  if (!entry.variant.availableForSale) {
    throw new CartError(
      400,
      'OUT_OF_STOCK',
      `"${entry.product.title} (${entry.variant.title})" is sold out.`,
    );
  }
  return entry;
}

/**
 * Converts a stored cart into the public `Cart` shape, filling in current
 * prices and product details and computing the totals.
 *
 * @param stored - The cart as stored.
 * @returns The `Cart` sent to clients.
 */
function toCart(stored: StoredCart): Cart {
  const lines: CartLine[] = [];
  for (const line of stored.lines) {
    const entry = variantIndex.get(line.variantId);
    // Can't happen with static fixtures, but don't crash if a variant vanishes.
    if (!entry) continue;
    const { product, variant } = entry;
    lines.push({
      id: line.id,
      quantity: line.quantity,
      merchandise: {
        id: variant.id,
        title: variant.title,
        price: variant.price,
        compareAtPrice: variant.compareAtPrice,
        availableForSale: variant.availableForSale,
        selectedOptions: variant.selectedOptions,
        image: variant.image ?? product.featuredImage,
        product: { id: product.id, handle: product.handle, title: product.title },
      },
      cost: {
        totalAmount: fromCents(
          toCents(variant.price) * line.quantity,
          variant.price.currencyCode,
        ),
      },
    });
  }

  // All mock prices share one currency, so the first line's currency is the cart's.
  const currencyCode = lines[0]?.cost.totalAmount.currencyCode ?? 'USD';
  const subtotalCents = lines.reduce(
    (sum, line) => sum + toCents(line.cost.totalAmount),
    0,
  );

  return {
    id: stored.id,
    lines,
    totalQuantity: lines.reduce((sum, line) => sum + line.quantity, 0),
    cost: { subtotalAmount: fromCents(subtotalCents, currencyCode) },
    updatedAt: stored.updatedAt,
  };
}

/**
 * Holds all carts and applies cart operations. Every operation validates its
 * whole input before changing anything, so a request either fully succeeds or
 * leaves the cart untouched.
 */
export class CartStore {
  /** All carts, by id. */
  readonly #carts = new Map<string, StoredCart>();

  /**
   * Creates a cart, optionally with initial lines.
   *
   * @param lines - Lines to add straight away.
   * @returns The new cart.
   * @throws CartError if any line is invalid (no cart is created then).
   */
  create(lines: CartLineInput[] = []): Cart {
    const stored: StoredCart = {
      id: randomUUID(),
      lines: [],
      updatedAt: new Date().toISOString(),
    };
    this.#applyAdd(stored, lines);
    this.#carts.set(stored.id, stored);
    return toCart(stored);
  }

  /**
   * Fetches a cart.
   *
   * @param cartId - The cart's id.
   * @returns The cart, or `undefined` if it doesn't exist (e.g. the API restarted).
   */
  get(cartId: string): Cart | undefined {
    const stored = this.#carts.get(cartId);
    return stored && toCart(stored);
  }

  /**
   * Adds lines. A variant already in the cart has its quantity increased
   * instead of getting a second line.
   *
   * @param cartId - The cart's id.
   * @param lines - Variants and quantities to add.
   * @returns The updated cart.
   * @throws CartError `CART_NOT_FOUND`, or a validation error.
   */
  addLines(cartId: string, lines: CartLineInput[]): Cart {
    const stored = this.#require(cartId);
    this.#applyAdd(stored, lines);
    return toCart(stored);
  }

  /**
   * Sets new quantities on existing lines. A quantity of `0` removes the line.
   *
   * @param cartId - The cart's id.
   * @param updates - Line ids and their new quantities.
   * @returns The updated cart.
   * @throws CartError `CART_NOT_FOUND`, `LINE_NOT_FOUND` or `INVALID_QUANTITY`.
   */
  updateLines(cartId: string, updates: CartLineUpdateInput[]): Cart {
    const stored = this.#require(cartId);

    // Validate everything first...
    for (const update of updates) {
      assertQuantity(update.quantity, 0);
      if (!stored.lines.some((line) => line.id === update.id)) {
        throw new CartError(
          404,
          'LINE_NOT_FOUND',
          `No cart line with id "${update.id}".`,
        );
      }
    }

    // ...then apply.
    for (const update of updates) {
      const line = stored.lines.find((l) => l.id === update.id)!;
      line.quantity = update.quantity;
    }
    stored.lines = stored.lines.filter((line) => line.quantity > 0);
    stored.updatedAt = new Date().toISOString();
    return toCart(stored);
  }

  /**
   * Removes one line.
   *
   * @param cartId - The cart's id.
   * @param lineId - The line to remove.
   * @returns The updated cart.
   * @throws CartError `CART_NOT_FOUND` or `LINE_NOT_FOUND`.
   */
  removeLine(cartId: string, lineId: string): Cart {
    return this.updateLines(cartId, [{ id: lineId, quantity: 0 }]);
  }

  /**
   * Returns a stored cart or throws.
   *
   * @param cartId - The cart's id.
   * @throws CartError `CART_NOT_FOUND` (404).
   */
  #require(cartId: string): StoredCart {
    const stored = this.#carts.get(cartId);
    if (!stored) {
      throw new CartError(404, 'CART_NOT_FOUND', `No cart with id "${cartId}".`);
    }
    return stored;
  }

  /**
   * Validates and adds lines to a stored cart, merging repeated variants
   * (including repeats within the same request).
   *
   * @param stored - The cart to change.
   * @param lines - Lines to add.
   * @throws CartError on the first invalid line, before any change is made.
   */
  #applyAdd(stored: StoredCart, lines: CartLineInput[]): void {
    // Work out the final quantity per variant, validating as we go.
    const finalQuantities = new Map<string, number>();
    for (const input of lines) {
      assertQuantity(input.quantity, 1);
      findPurchasableVariant(input.merchandiseId);
      const existing =
        finalQuantities.get(input.merchandiseId) ??
        stored.lines.find((line) => line.variantId === input.merchandiseId)?.quantity ??
        0;
      const total = existing + input.quantity;
      if (total > MAX_LINE_QUANTITY) {
        throw new CartError(
          400,
          'QUANTITY_LIMIT',
          `You can have at most ${MAX_LINE_QUANTITY} of one item in your cart.`,
        );
      }
      finalQuantities.set(input.merchandiseId, total);
    }

    // Everything is valid: apply.
    for (const [variantId, quantity] of finalQuantities) {
      const line = stored.lines.find((l) => l.variantId === variantId);
      if (line) {
        line.quantity = quantity;
      } else {
        stored.lines.push({ id: randomUUID(), variantId, quantity });
      }
    }
    if (finalQuantities.size > 0) stored.updatedAt = new Date().toISOString();
  }
}

/** The single store used by the running API. Tests create their own. */
export const cartStore = new CartStore();
