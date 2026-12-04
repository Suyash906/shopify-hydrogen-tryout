/**
 * Route: product list (`/products`). Shows every product from the Node mock API.
 */
import {useLoaderData} from 'react-router';
import type {Route} from './+types/products._index';
import {createApiClient} from '~/lib/api.server';
import {ProductCard} from '~/components/product/ProductCard';
import {RouteError} from '~/components/common/RouteError';

/** Cards in the first rows load eagerly; the rest load as you scroll. */
const EAGER_IMAGE_COUNT = 4;

export const meta: Route.MetaFunction = () => {
  return [{title: 'Hydrogen | All products'}];
};

/**
 * Loads the full product list on the server.
 *
 * @param args - React Router loader arguments; `context.env` holds `MOCK_API_URL`.
 * @returns The products and the total count.
 * @throws ApiError if the API fails; React Router then renders the error boundary.
 */
export async function loader({context}: Route.LoaderArgs) {
  const api = createApiClient(context.env.MOCK_API_URL);
  const {products, total} = await api.getProducts();
  return {products, total};
}

/** The product list page component. */
export default function Products() {
  const {products, total} = useLoaderData<typeof loader>();

  return (
    <div className="collection">
      <h1>All products</h1>
      <p>{total} products</p>
      <div className="products-grid">
        {products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            loading={index < EAGER_IMAGE_COUNT ? 'eager' : 'lazy'}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Rendered instead of the page when the loader throws (e.g. the API is down).
 * Defined here, not left to the root boundary, so the header stays visible.
 */
export function ErrorBoundary({error}: Route.ErrorBoundaryProps) {
  return <RouteError error={error} />;
}
