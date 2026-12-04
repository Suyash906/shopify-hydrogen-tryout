/**
 * Route: cart page (`/cart`) and the cart's form action.
 *
 * Every cart change in the app (add, update, remove) is a form POST here; see
 * `lib/cart.ts` for the form fields. The cart itself lives on the Node mock
 * API; the session cookie only remembers its id.
 */
import {data, useActionData, useLoaderData} from 'react-router';
import type {Route} from './+types/cart';
import {createApiClient} from '~/lib/api.server';
import {loadCart, performCartAction} from '~/lib/cart.server';
import {CartMain} from '~/components/cart/CartMain';
import {RouteError} from '~/components/common/RouteError';

export const meta: Route.MetaFunction = () => {
  return [{title: `Hydrogen | Cart`}];
};

/**
 * Loads the visitor's cart for the page.
 *
 * @param args - React Router loader arguments; `context.session` holds the cart id.
 * @returns The cart, or `null` if the visitor has none.
 */
export async function loader({context}: Route.LoaderArgs) {
  const api = createApiClient(context.env.MOCK_API_URL);
  return {cart: await loadCart(api, context.session)};
}

/**
 * Applies one cart change submitted as a form.
 *
 * Responds 400 when the change was rejected (e.g. sold out), so React Router
 * knows nothing changed. Fetchers still receive the body, which carries the
 * error message to show.
 *
 * @param args - React Router action arguments.
 * @returns `CartActionResult`: the updated cart and an error message, if any.
 */
export async function action({request, context}: Route.ActionArgs) {
  const api = createApiClient(context.env.MOCK_API_URL);
  const result = await performCartAction(
    api,
    context.session,
    await request.formData(),
  );
  return data(result, {status: result.error ? 400 : 200});
}

/** The cart page component. */
export default function CartPage() {
  const {cart: loadedCart} = useLoaderData<typeof loader>();
  // After a form post without JavaScript, the action's result is the freshest cart.
  const actionData = useActionData<typeof action>();
  const cart = actionData?.cart ?? loadedCart;

  return (
    <div className="cart">
      <h1>Cart</h1>
      <CartMain layout="page" cart={cart} error={actionData?.error} />
    </div>
  );
}

/** Shown when the cart can't be loaded (e.g. the API is down). */
export function ErrorBoundary({error}: Route.ErrorBoundaryProps) {
  return (
    <RouteError
      error={error}
      backTo="/products"
      backLabel="Continue shopping"
    />
  );
}
