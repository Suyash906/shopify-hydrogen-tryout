/**
 * Component: the cart (lines plus summary), used both on the /cart page and
 * in the slide-out cart drawer.
 */
import {Link} from 'react-router';
import type {Cart} from '@hydrogen-tryout/types';
import {useAside} from '~/components/layout/Aside';
import {CartLineItem} from '~/components/cart/CartLineItem';
import {CartSummary} from '~/components/cart/CartSummary';
import {useOptimisticCart} from '~/lib/cart';

/** Where the cart is shown: the full page or the drawer. */
export type CartLayout = 'page' | 'aside';

/**
 * The cart contents.
 *
 * @param props.cart - The cart from the server, or `null` if there's none yet.
 * @param props.layout - `"page"` or `"aside"`.
 * @param props.error - A message from the last failed cart change, if any.
 */
export function CartMain({
  cart: serverCart,
  layout,
  error,
}: {
  cart: Cart | null;
  layout: CartLayout;
  error?: string | null;
}) {
  // Apply in-flight changes so quantity clicks show up immediately.
  const cart = useOptimisticCart(serverCart);
  const lines = cart?.lines ?? [];

  return (
    <section
      className="cart-main"
      aria-label={layout === 'page' ? 'Cart page' : 'Cart drawer'}
    >
      {error && (
        <p className="cart-error" role="alert">
          {error}
        </p>
      )}
      {lines.length === 0 ? (
        <CartEmpty layout={layout} />
      ) : (
        <div className="cart-details">
          <ul aria-label="Line items">
            {lines.map((line) => (
              <CartLineItem key={line.id} line={line} layout={layout} />
            ))}
          </ul>
          {cart && <CartSummary cart={cart} layout={layout} />}
        </div>
      )}
    </section>
  );
}

/**
 * Message shown when the cart has no lines, with a link back to the products.
 *
 * @param props.layout - In the drawer, following the link closes the drawer.
 */
function CartEmpty({layout}: {layout: CartLayout}) {
  const {close} = useAside();
  return (
    <div className="cart-empty">
      <p>Your cart is empty.</p>
      <Link
        to="/products"
        onClick={() => {
          if (layout === 'aside') close();
        }}
        prefetch="viewport"
      >
        Continue shopping →
      </Link>
    </div>
  );
}
