/**
 * Variant selection for products from the mock API.
 *
 * The selected options live in the URL as search params, e.g.
 * `/products/classic-tee?Size=M&Color=Black`. That makes every variant
 * linkable and lets the server render the right price and stock state without
 * any client-side JavaScript.
 */
import type {Product, ProductVariant} from '@hydrogen-tryout/types';

/**
 * Picks the variant that matches the options in the URL.
 *
 * @param product - The product whose variants to search.
 * @param searchParams - The page URL's search params, e.g. `?Size=M&Color=Black`.
 * @returns The variant matching every option set in the URL. If the URL sets
 *   no options, or no variant matches them, the first in-stock variant (or else
 *   the first variant).
 */
export function selectVariant(
  product: Product,
  searchParams: URLSearchParams,
): ProductVariant | undefined {
  const requested = product.options.filter((option) =>
    searchParams.has(option.name),
  );

  if (requested.length > 0) {
    const match = product.variants.find((variant) =>
      requested.every((option) =>
        variant.selectedOptions.some(
          (selected) =>
            selected.name === option.name &&
            selected.value === searchParams.get(option.name),
        ),
      ),
    );
    if (match) return match;
  }

  return (
    product.variants.find((v) => v.availableForSale) ?? product.variants[0]
  );
}

/**
 * Builds the search string for switching one option while keeping the others,
 * e.g. moving from `Size=M & Color=Black` to `Size=L & Color=Black`.
 *
 * @param variant - The currently selected variant.
 * @param name - The option to change, e.g. `"Size"`.
 * @param value - The new value, e.g. `"L"`.
 * @returns A search string such as `"?Size=L&Color=Black"`.
 */
export function optionSearch(
  variant: ProductVariant,
  name: string,
  value: string,
): string {
  const params = new URLSearchParams();
  for (const option of variant.selectedOptions) {
    params.set(option.name, option.name === name ? value : option.value);
  }
  return `?${params.toString()}`;
}

/**
 * Finds the variant you would land on after switching one option, so the UI
 * can show whether that choice is in stock.
 *
 * @param product - The product being viewed.
 * @param variant - The currently selected variant.
 * @param name - The option that would change, e.g. `"Size"`.
 * @param value - The value it would change to, e.g. `"XL"`.
 * @returns The matching variant, or `undefined` if that combination doesn't exist.
 */
export function variantAfterSwitch(
  product: Product,
  variant: ProductVariant,
  name: string,
  value: string,
): ProductVariant | undefined {
  return product.variants.find((candidate) =>
    candidate.selectedOptions.every((option) =>
      option.name === name
        ? option.value === value
        : variant.selectedOptions.some(
            (current) =>
              current.name === option.name && current.value === option.value,
          ),
    ),
  );
}
