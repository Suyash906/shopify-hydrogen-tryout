/**
 * Route: home page (`/`). Shows the featured collection and a few products,
 * both loaded from the Node mock API.
 */
import {Suspense} from 'react';
import {Await, Link, useLoaderData} from 'react-router';
import type {Collection, Product} from '@hydrogen-tryout/types';
import type {Route} from './+types/_index';
import {createApiClient} from '~/lib/api.server';
import {ProductCard} from '~/components/product/ProductCard';
import {RouteError} from '~/components/common/RouteError';

/** How many products to show in the "Featured products" grid. */
const FEATURED_PRODUCT_COUNT = 4;

export const meta: Route.MetaFunction = () => {
  return [{title: 'Hydrogen | Home'}];
};

/**
 * Loads the home page data on the server.
 *
 * Data is split in two. "Critical" data is awaited before the page renders;
 * "deferred" data is returned as a still-pending Promise, which React Router
 * streams to the browser once it resolves. That keeps the first byte fast.
 *
 * @param args - React Router loader arguments; `context.env` holds `MOCK_API_URL`.
 * @returns The featured collection (critical) and a Promise of products (deferred).
 */
export async function loader(args: Route.LoaderArgs) {
  const api = createApiClient(args.context.env.MOCK_API_URL);

  // Start the deferred request first so both requests run in parallel.
  const featuredProducts = loadDeferredData(api);
  const criticalData = await loadCriticalData(api);

  return {...criticalData, featuredProducts};
}

/**
 * Loads the data needed above the fold. If this fails, the page shows the
 * error boundary instead of rendering half-empty.
 *
 * @param api - The mock API client.
 * @returns The first collection, used as the hero banner (or `null` if there are none).
 */
async function loadCriticalData(api: ReturnType<typeof createApiClient>) {
  const collections = await api.getCollections();
  return {featuredCollection: collections[0] ?? null};
}

/**
 * Loads the data shown below the fold. Errors are logged and swallowed, so a
 * failure only hides this section instead of breaking the whole page.
 *
 * @param api - The mock API client.
 * @returns A Promise of products, or of `null` if the request failed.
 */
function loadDeferredData(
  api: ReturnType<typeof createApiClient>,
): Promise<Product[] | null> {
  return api
    .getProducts({limit: FEATURED_PRODUCT_COUNT})
    .then((response) => response.products)
    .catch((error: unknown) => {
      console.error(error);
      return null;
    });
}

/** The home page component. Reads its data from the loader above. */
export default function Homepage() {
  const data = useLoaderData<typeof loader>();
  return (
    <div className="home">
      <FeaturedCollection collection={data.featuredCollection} />
      <FeaturedProducts products={data.featuredProducts} />
    </div>
  );
}

/**
 * Hero banner linking to a collection.
 *
 * @param props.collection - The collection to feature; renders nothing when `null`.
 */
function FeaturedCollection({collection}: {collection: Collection | null}) {
  if (!collection) return null;
  const image = collection.image;
  return (
    <Link
      className="featured-collection"
      to={`/collections/${collection.handle}`}
    >
      {image && (
        <div className="featured-collection-image">
          <img
            src={image.url}
            alt={image.altText ?? collection.title}
            width={image.width}
            height={image.height}
          />
        </div>
      )}
      <h1>{collection.title}</h1>
    </Link>
  );
}

/**
 * Grid of products that streams in after the rest of the page.
 *
 * @param props.products - Pending products from the loader. `<Suspense>` shows
 *   the fallback until it resolves, then `<Await>` renders the result.
 */
function FeaturedProducts({products}: {products: Promise<Product[] | null>}) {
  return (
    <section
      className="recommended-products"
      aria-labelledby="featured-products"
    >
      <h2 id="featured-products">Featured Products</h2>
      <Suspense fallback={<div>Loading...</div>}>
        <Await resolve={products}>
          {(resolved) =>
            resolved ? (
              <div className="recommended-products-grid">
                {resolved.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <p>Products are unavailable right now.</p>
            )
          }
        </Await>
      </Suspense>
      <p>
        <Link to="/products">View all products →</Link>
      </p>
    </section>
  );
}

/**
 * Rendered instead of the page when the loader throws (e.g. the API is down).
 * Defined here, not left to the root boundary, so the header stays visible.
 */
export function ErrorBoundary({error}: Route.ErrorBoundaryProps) {
  return <RouteError error={error} />;
}
