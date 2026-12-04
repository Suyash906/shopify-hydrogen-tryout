/**
 * Helpers that build complete, Storefront-API-shaped mock objects from a small
 * amount of input. They keep the fixture files short and guarantee that derived
 * fields (variants, price range, availability) are always consistent.
 */
import type {
  Image,
  Money,
  Product,
  ProductOption,
  ProductVariant,
  SelectedOption,
} from '@hydrogen-tryout/types';

/** Currency used for every mock price. */
const CURRENCY = 'USD';

/**
 * Builds a placeholder image from picsum.photos. The `seed` makes the same
 * product always get the same picture.
 *
 * @param seed - Any stable string, usually the product handle.
 * @param altText - Alternative text for screen readers.
 * @returns An `Image` that is 800×800 pixels.
 */
export function placeholderImage(seed: string, altText: string): Image {
  return {
    id: `image-${seed}`,
    url: `https://picsum.photos/seed/${encodeURIComponent(seed)}/800/800`,
    altText,
    width: 800,
    height: 800,
  };
}

/**
 * Wraps a numeric price in a `Money` object with a two-decimal string amount.
 *
 * @param amount - Price as a number, e.g. `29.9`.
 * @returns `Money`, e.g. `{ amount: "29.90", currencyCode: "USD" }`.
 */
export function money(amount: number): Money {
  return { amount: amount.toFixed(2), currencyCode: CURRENCY };
}

/**
 * Returns every combination of option values (the cartesian product).
 * For Size [S, M] × Color [Black, White] it returns four combinations.
 *
 * @param options - The product's options and their values.
 * @returns One `SelectedOption[]` per combination. With no options it returns a
 *   single empty combination, so the product still gets one default variant.
 */
function combinations(options: ProductOption[]): SelectedOption[][] {
  return options.reduce<SelectedOption[][]>(
    (acc, option) =>
      acc.flatMap((combo) =>
        option.values.map((value) => [...combo, { name: option.name, value }]),
      ),
    [[]],
  );
}

/** Minimal input needed to describe a mock product. */
export interface ProductSeed {
  /** URL-friendly unique name, e.g. `"classic-tee"`. */
  handle: string;
  title: string;
  description: string;
  vendor: string;
  /** Base price of every variant, in dollars. */
  price: number;
  /** Original price, set only for products on sale. */
  compareAtPrice?: number;
  /** Options such as Size or Color; omit for a single-variant product. */
  options?: ProductOption[];
  /** Extra charge for specific option values, e.g. `{ XL: 5 }` adds $5 to XL. */
  surcharges?: Record<string, number>;
  /** Option values that are out of stock, e.g. `["XL"]`. */
  soldOut?: string[];
  tags?: string[];
}

/**
 * Expands a `ProductSeed` into a full `Product`. It generates one variant per
 * option combination, then derives `priceRange` and `availableForSale` from the
 * variants.
 *
 * @param seed - The short product description.
 * @param index - Position in the catalogue, used to build stable IDs.
 * @returns A complete `Product`.
 */
export function makeProduct(seed: ProductSeed, index: number): Product {
  const options = seed.options ?? [];
  const surcharges = seed.surcharges ?? {};
  const soldOut = new Set(seed.soldOut ?? []);
  const featuredImage = placeholderImage(seed.handle, seed.title);

  const variants: ProductVariant[] = combinations(options).map((selected, i) => {
    // Add up any surcharges that apply to this combination's option values.
    const extra = selected.reduce((sum, opt) => sum + (surcharges[opt.value] ?? 0), 0);
    return {
      id: `variant-${index + 1}-${i + 1}`,
      title: selected.length ? selected.map((opt) => opt.value).join(' / ') : 'Default',
      availableForSale: !selected.some((opt) => soldOut.has(opt.value)),
      price: money(seed.price + extra),
      compareAtPrice:
        seed.compareAtPrice !== undefined ? money(seed.compareAtPrice + extra) : null,
      selectedOptions: selected,
      image: null,
    };
  });

  const prices = variants.map((v) => Number(v.price.amount));

  return {
    id: `product-${index + 1}`,
    handle: seed.handle,
    title: seed.title,
    description: seed.description,
    vendor: seed.vendor,
    availableForSale: variants.some((v) => v.availableForSale),
    featuredImage,
    images: [
      featuredImage,
      placeholderImage(`${seed.handle}-2`, `${seed.title}, alternate view`),
    ],
    priceRange: {
      minVariantPrice: money(Math.min(...prices)),
      maxVariantPrice: money(Math.max(...prices)),
    },
    options,
    variants,
    tags: seed.tags ?? [],
  };
}
