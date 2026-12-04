/**
 * Route: collection list (`/collections`). Shows every collection from the Node mock API.
 */
import {Link, useLoaderData} from 'react-router';
import type {Collection} from '@hydrogen-tryout/types';
import type {Route} from './+types/collections._index';
import {createApiClient} from '~/lib/api.server';
import {RouteError} from '~/components/common/RouteError';

export const meta: Route.MetaFunction = () => {
  return [{title: 'Hydrogen | Collections'}];
};

/**
 * Loads all collections on the server.
 *
 * @param args - React Router loader arguments; `context.env` holds `MOCK_API_URL`.
 * @returns The collections, without their products.
 * @throws ApiError if the API fails; React Router then renders the error boundary.
 */
export async function loader({context}: Route.LoaderArgs) {
  const api = createApiClient(context.env.MOCK_API_URL);
  return {collections: await api.getCollections()};
}

/** The collection list page component. */
export default function Collections() {
  const {collections} = useLoaderData<typeof loader>();

  return (
    <div className="collections">
      <h1>Collections</h1>
      <div className="collections-grid">
        {collections.map((collection, index) => (
          <CollectionCard
            key={collection.id}
            collection={collection}
            // The first two cards are visible on load, so don't lazy-load them.
            loading={index < 2 ? 'eager' : 'lazy'}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * A collection tile (image and title) linking to the collection page.
 *
 * @param props.collection - The collection to show.
 * @param props.loading - Image loading strategy.
 */
function CollectionCard({
  collection,
  loading,
}: {
  collection: Collection;
  loading: 'eager' | 'lazy';
}) {
  const image = collection.image;
  return (
    <Link
      className="collection-item"
      to={`/collections/${collection.handle}`}
      prefetch="intent"
    >
      {image && (
        <img
          src={image.url}
          alt={image.altText ?? collection.title}
          width={image.width}
          height={image.height}
          loading={loading}
        />
      )}
      <h5>{collection.title}</h5>
    </Link>
  );
}

/**
 * Rendered instead of the page when the loader throws (e.g. the API is down).
 * Defined here, not left to the root boundary, so the header stays visible.
 */
export function ErrorBoundary({error}: Route.ErrorBoundaryProps) {
  return <RouteError error={error} />;
}
