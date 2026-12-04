/**
 * Route: collection page (`/collections/:handle`). Shows one collection and its
 * products from the Node mock API.
 */
import {isRouteErrorResponse, Link, useLoaderData} from 'react-router';
import type {Route} from './+types/collections.$handle';
import {createApiClient} from '~/lib/api.server';
import {ProductCard} from '~/components/ProductCard';

export const meta: Route.MetaFunction = ({data}) => {
  return [{title: `Hydrogen | ${data?.collection.title ?? 'Collection'}`}];
};

/**
 * Loads one collection with its products.
 *
 * @param args - React Router loader arguments: `params.handle` comes from the
 *   URL, and `context.env` holds `MOCK_API_URL`.
 * @returns The collection, including its products.
 * @throws A 404 `Response` when no collection has this handle.
 */
export async function loader({params, context}: Route.LoaderArgs) {
  const api = createApiClient(context.env.MOCK_API_URL);
  const collection = await api.getCollection(params.handle);

  if (!collection) {
    throw new Response(`Collection "${params.handle}" not found`, {
      status: 404,
    });
  }

  return {collection};
}

/** The collection page component. */
export default function CollectionPage() {
  const {collection} = useLoaderData<typeof loader>();

  return (
    <div className="collection">
      <h1>{collection.title}</h1>
      <p className="collection-description">{collection.description}</p>
      <div className="products-grid">
        {collection.products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            loading={index < 4 ? 'eager' : 'lazy'}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Rendered instead of the page when the loader throws: "not found" for 404s,
 * and a generic message otherwise (e.g. the API being down).
 */
export function ErrorBoundary({error}: Route.ErrorBoundaryProps) {
  // A `Response` thrown by the loader arrives here as a "route error response".
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <div className="collection">
      <h1>{isNotFound ? 'Collection not found' : 'Something went wrong'}</h1>
      <p>
        {isNotFound
          ? "We couldn't find that collection."
          : 'We could not load this collection. Please try again later.'}
      </p>
      <Link to="/collections">Browse all collections</Link>
    </div>
  );
}
