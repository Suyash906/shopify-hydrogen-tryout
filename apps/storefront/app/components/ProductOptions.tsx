/**
 * Component: option pickers (Size, Color, ...) for the product page.
 *
 * Each value is a link to the same page with that option changed in the URL
 * (`?Size=L&Color=Black`), so choosing an option re-runs the loader and the
 * server renders the matching price and stock state, even without JavaScript.
 */
import {Link} from 'react-router';
import type {Product, ProductVariant} from '@hydrogen-tryout/types';
import {optionSearch, variantAfterSwitch} from '~/lib/product-options';

/**
 * Renders one row of option buttons per product option. Values whose variant
 * is out of stock get the `is-unavailable` class (greyed out, struck through)
 * but stay clickable, so shoppers can still see the price and "Sold out" state.
 *
 * @param props.product - The product being viewed.
 * @param props.selectedVariant - The variant currently selected via the URL.
 * @returns The pickers, or `null` when no option has more than one value.
 */
export function ProductOptions({
  product,
  selectedVariant,
}: {
  product: Product;
  selectedVariant: ProductVariant;
}) {
  // A product with a single value per option has nothing to choose.
  if (product.options.every((option) => option.values.length <= 1)) return null;

  return (
    <div className="product-options-list">
      {product.options.map((option) => {
        const current = selectedVariant.selectedOptions.find(
          (selected) => selected.name === option.name,
        )?.value;

        return (
          <fieldset className="product-options" key={option.name}>
            <legend>
              {option.name}: <strong>{current}</strong>
            </legend>
            <div className="product-options-grid">
              {option.values.map((value) => {
                const target = variantAfterSwitch(
                  product,
                  selectedVariant,
                  option.name,
                  value,
                );
                const isSelected = value === current;
                const isAvailable = target?.availableForSale ?? false;
                const classes = [
                  'product-options-item',
                  isSelected && 'is-selected',
                  !isAvailable && 'is-unavailable',
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <Link
                    key={value}
                    className={classes}
                    to={optionSearch(selectedVariant, option.name, value)}
                    // Update the URL in place instead of adding a history entry
                    // per click, and keep the scroll position.
                    replace
                    preventScrollReset
                    aria-current={isSelected ? 'true' : undefined}
                    aria-label={
                      isAvailable
                        ? `${option.name} ${value}`
                        : `${option.name} ${value} (sold out)`
                    }
                  >
                    {value}
                  </Link>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
