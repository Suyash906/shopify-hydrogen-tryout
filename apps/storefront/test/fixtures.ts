/**
 * Test fixtures: small factories that build realistic `Product` objects shaped
 * like the mock API's responses. Tests override only the fields they care
 * about, which keeps each test focused on what it checks.
 */
import type {Money, Product, ProductVariant} from '@hydrogen-tryout/types';

/**
 * Builds a `Money` value in US dollars.
 *
 * @param amount - Decimal amount as a string, e.g. `"24.00"`.
 * @returns A `Money` object.
 */
export function usd(amount: string): Money {
  return {amount, currencyCode: 'USD'};
}

/**
 * Builds a variant of the "Classic Tee" with the given size and colour.
 *
 * @param size - Value of the `Size` option, e.g. `"M"`.
 * @param color - Value of the `Color` option, e.g. `"Black"`.
 * @param overrides - Any fields to replace, e.g. `{availableForSale: false}`.
 * @returns A `ProductVariant`.
 */
export function makeVariant(
  size: string,
  color: string,
  overrides: Partial<ProductVariant> = {},
): ProductVariant {
  return {
    id: `variant-${size}-${color}`.toLowerCase(),
    title: `${size} / ${color}`,
    availableForSale: true,
    price: usd('24.00'),
    compareAtPrice: null,
    selectedOptions: [
      {name: 'Size', value: size},
      {name: 'Color', value: color},
    ],
    image: null,
    ...overrides,
  };
}

/**
 * Builds a "Classic Tee" product with two options (Size: S/M, Color:
 * Black/White) and one variant per combination, all in stock at $24.
 *
 * @param overrides - Any fields to replace, e.g. `{variants: [...]}`.
 * @returns A `Product`.
 */
export function makeProduct(overrides: Partial<Product> = {}): Product {
  const image = {
    id: 'image-classic-tee',
    url: 'https://example.com/images/classic-tee.jpg',
    altText: 'A black cotton T-shirt',
    width: 800,
    height: 1000,
  };

  return {
    id: 'product-classic-tee',
    handle: 'classic-tee',
    title: 'Classic Tee',
    description: 'A soft cotton T-shirt.',
    vendor: 'Tryout Apparel',
    availableForSale: true,
    featuredImage: image,
    images: [image],
    priceRange: {minVariantPrice: usd('24.00'), maxVariantPrice: usd('24.00')},
    options: [
      {name: 'Size', values: ['S', 'M']},
      {name: 'Color', values: ['Black', 'White']},
    ],
    variants: [
      makeVariant('S', 'Black'),
      makeVariant('S', 'White'),
      makeVariant('M', 'Black'),
      makeVariant('M', 'White'),
    ],
    tags: ['tops'],
    ...overrides,
  };
}
