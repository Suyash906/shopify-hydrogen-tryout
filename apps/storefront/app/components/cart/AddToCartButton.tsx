/**
 * Component: "Add to cart" button for the product page.
 */
import {useEffect, useRef} from 'react';
import {useFetcher} from 'react-router';
import {useAside} from '~/components/layout/Aside';
import {CART_ACTION_PATH, type CartActionResult} from '~/lib/cart';

/**
 * Adds one unit of a variant to the cart.
 *
 * Without JavaScript the form posts to /cart and the browser shows the cart
 * page. With JavaScript it submits in the background, the header count updates
 * straight away (see `useOptimisticCart`), and the cart drawer opens once the
 * server confirms. Errors from the server (e.g. sold out) appear below.
 *
 * @param props.merchandiseId - The variant to add (`ProductVariant.id`).
 * @param props.disabled - Disable the button, e.g. when the variant is sold out.
 * @param props.children - Button text.
 */
export function AddToCartButton({
  merchandiseId,
  disabled = false,
  children,
}: {
  merchandiseId: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const fetcher = useFetcher<CartActionResult>();
  const {open} = useAside();
  const isAdding = fetcher.state !== 'idle';

  // Open the drawer when a submission finishes without an error. The ref
  // makes sure each completed submission opens it only once.
  const handledData = useRef<CartActionResult | undefined>(undefined);
  useEffect(() => {
    if (
      fetcher.state === 'idle' &&
      fetcher.data &&
      fetcher.data !== handledData.current
    ) {
      handledData.current = fetcher.data;
      if (!fetcher.data.error) open('cart');
    }
  }, [fetcher.state, fetcher.data, open]);

  return (
    <fetcher.Form method="post" action={CART_ACTION_PATH}>
      <input type="hidden" name="intent" value="add" />
      <input type="hidden" name="merchandiseId" value={merchandiseId} />
      <input type="hidden" name="quantity" value="1" />
      <button
        type="submit"
        className="product-add-to-cart"
        disabled={disabled || isAdding}
      >
        {isAdding ? 'Adding…' : children}
      </button>
      {fetcher.data?.error && (
        <p className="cart-error" role="alert">
          {fetcher.data.error}
        </p>
      )}
    </fetcher.Form>
  );
}
