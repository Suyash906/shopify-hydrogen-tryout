/**
 * Component: formatted price, with the original price struck through when the
 * item is on sale.
 */
import type {Money} from '@hydrogen-tryout/types';

/**
 * Formats a `Money` value for display, e.g. `{amount: "24.00", currencyCode: "USD"}`
 * becomes `"$24.00"`.
 *
 * @param money - The amount and currency to format.
 * @returns The localised price string.
 */
export function formatMoney(money: Money): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: money.currencyCode,
  }).format(Number(money.amount));
}

/**
 * Shows a price, plus the struck-through original price when `compareAtPrice`
 * is set. Reuses the template's `product-price` styles.
 *
 * @param props.price - The current selling price.
 * @param props.compareAtPrice - The original price, for items on sale.
 * @param props.prefix - Optional text before the price, e.g. `"From "`.
 */
export function Price({
  price,
  compareAtPrice,
  prefix,
}: {
  price: Money;
  compareAtPrice?: Money | null;
  prefix?: string;
}) {
  const current = (
    <span>
      {prefix}
      {formatMoney(price)}
    </span>
  );

  return (
    <div aria-label="Price" className="product-price" role="group">
      {compareAtPrice ? (
        <div className="product-price-on-sale">
          {current}
          <s>{formatMoney(compareAtPrice)}</s>
        </div>
      ) : (
        current
      )}
    </div>
  );
}
