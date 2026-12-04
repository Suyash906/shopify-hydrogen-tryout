/**
 * Component: one row of the cart (image, title, options, price, quantity
 * controls and a remove button).
 */
import {Link, useFetcher} from 'react-router';
import type {CartLine} from '@hydrogen-tryout/types';
import {useAside} from '~/components/layout/Aside';
import {Price} from '~/components/product/Price';
import {CART_ACTION_PATH, MAX_LINE_QUANTITY} from '~/lib/cart';
import type {CartLayout} from '~/components/cart/CartMain';

/**
 * Builds the product page URL that preselects this line's variant.
 *
 * @param line - The cart line.
 * @returns e.g. `/products/classic-tee?Size=M&Color=Black`.
 */
export function lineProductUrl(line: CartLine): string {
  const params = new URLSearchParams();
  for (const option of line.merchandise.selectedOptions) {
    params.set(option.name, option.value);
  }
  const search = params.toString();
  return `/products/${line.merchandise.product.handle}${search ? `?${search}` : ''}`;
}

/**
 * A cart row.
 *
 * @param props.line - The line to show.
 * @param props.layout - `"page"` on /cart, `"aside"` in the slide-out drawer.
 *   In the drawer, clicking the product closes the drawer.
 */
export function CartLineItem({
  line,
  layout,
}: {
  line: CartLine;
  layout: CartLayout;
}) {
  const {close} = useAside();
  const {merchandise} = line;
  const image = merchandise.image;
  // Products without options have a single "Default" variant: nothing to list.
  const options =
    merchandise.title === 'Default' ? [] : merchandise.selectedOptions;

  return (
    <li className="cart-line">
      <div className="cart-line-inner">
        {image && (
          <img
            src={image.url}
            alt={image.altText ?? merchandise.product.title}
            width={100}
            height={100}
            loading="lazy"
          />
        )}
        <div className="cart-line-details">
          <Link
            prefetch="intent"
            to={lineProductUrl(line)}
            onClick={() => {
              if (layout === 'aside') close();
            }}
          >
            <strong>{merchandise.product.title}</strong>
          </Link>
          {options.length > 0 && (
            <ul className="cart-line-options">
              {options.map((option) => (
                <li key={option.name}>
                  <small>
                    {option.name}: {option.value}
                  </small>
                </li>
              ))}
            </ul>
          )}
          <Price price={line.cost.totalAmount} />
          <CartLineQuantity line={line} />
        </div>
      </div>
    </li>
  );
}

/**
 * Quantity controls: − / + buttons and a remove button. Each button submits
 * its own small form to the `/cart` action.
 *
 * @param props.line - The line being changed.
 */
function CartLineQuantity({line}: {line: CartLine}) {
  const {id, quantity} = line;

  return (
    <div className="cart-line-quantity">
      <small>Quantity: {quantity} &nbsp;&nbsp;</small>
      <CartLineButton
        fields={{intent: 'update', lineId: id, quantity: String(quantity - 1)}}
        label="Decrease quantity"
        disabled={quantity <= 1}
      >
        <span>&#8722;</span>
      </CartLineButton>
      &nbsp;
      <CartLineButton
        fields={{intent: 'update', lineId: id, quantity: String(quantity + 1)}}
        label="Increase quantity"
        disabled={quantity >= MAX_LINE_QUANTITY}
      >
        <span>&#43;</span>
      </CartLineButton>
      &nbsp;
      <CartLineButton fields={{intent: 'remove', lineId: id}} label="Remove">
        Remove
      </CartLineButton>
    </div>
  );
}

/**
 * A button that posts a cart change without leaving the page.
 *
 * `fetcher.Form` behaves like a normal `<form>` before JavaScript loads (the
 * browser posts and navigates to /cart). Afterwards it submits in the
 * background, and `useOptimisticCart` shows the change immediately.
 *
 * @param props.fields - Hidden form fields, e.g. `{intent: 'remove', lineId}`.
 * @param props.label - Accessible name, e.g. "Increase quantity".
 * @param props.disabled - Disables the button.
 * @param props.children - Button content.
 */
function CartLineButton({
  fields,
  label,
  disabled = false,
  children,
}: {
  fields: Record<string, string>;
  label: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const fetcher = useFetcher();
  return (
    <fetcher.Form method="post" action={CART_ACTION_PATH}>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button type="submit" aria-label={label} disabled={disabled}>
        {children}
      </button>
    </fetcher.Form>
  );
}
