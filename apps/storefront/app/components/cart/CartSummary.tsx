/**
 * Component: cart totals and the (not yet available) checkout button.
 */
import type {Cart} from '@hydrogen-tryout/types';
import {Price} from '~/components/product/Price';
import type {CartLayout} from '~/components/cart/CartMain';

/**
 * Shows the subtotal. Checkout isn't part of the mock API, so the button is
 * disabled and explains why.
 *
 * @param props.cart - The cart being summarised.
 * @param props.layout - `"page"` or `"aside"`; selects the template's layout class.
 */
export function CartSummary({cart, layout}: {cart: Cart; layout: CartLayout}) {
  const className =
    layout === 'page' ? 'cart-summary-page' : 'cart-summary-aside';

  return (
    <div aria-labelledby="cart-summary" className={className}>
      <h4 id="cart-summary">Totals</h4>
      <dl className="cart-subtotal">
        <dt>Subtotal</dt>
        <dd>
          <Price price={cart.cost.subtotalAmount} />
        </dd>
      </dl>
      <p>
        <small>Taxes and shipping are not calculated in this demo.</small>
      </p>
      <button type="button" className="cart-checkout" disabled>
        Checkout (not available in the mock store)
      </button>
    </div>
  );
}
