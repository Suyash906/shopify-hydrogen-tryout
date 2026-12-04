/**
 * Route: product detail page (`/products/:handle`), with data from the Node mock API.
 *
 * The selected variant is driven by URL search params (`?Size=M&Color=Black`);
 * see `ProductOptions`. The loader picks the matching variant on the server.
 */
import {Link, useLoaderData} from 'react-router';
import type {Route} from './+types/products.$handle';
import {createApiClient} from '~/lib/api.server';
import {selectVariant} from '~/lib/product-options';
import {AddToCartButton} from '~/components/cart/AddToCartButton';
import {Badge, BADGE_LABELS, badgeFor} from '~/components/product/Badge';
import {Price} from '~/components/product/Price';
import {ProductGallery} from '~/components/product/ProductGallery';
import {ProductOptions} from '~/components/product/ProductOptions';
import {RouteError} from '~/components/common/RouteError';

export const meta: Route.MetaFunction = ({data}) => {
  return [
    {title: `Hydrogen | ${data?.product.title ?? 'Product'}`},
    {name: 'description', content: data?.product.description ?? ''},
    {rel: 'canonical', href: `/products/${data?.product.handle ?? ''}`},
  ];
};

/**
 * Loads one product and works out which variant the URL selects.
 *
 * @param args - React Router loader arguments: `params.handle` comes from the
 *   URL, and `context.env` holds `MOCK_API_URL`.
 * @returns The product and the selected variant.
 * @throws A 404 `Response` when no product has this handle; React Router then
 *   renders `ErrorBoundary` below.
 */
export async function loader({params, context, request}: Route.LoaderArgs) {
  const api = createApiClient(context.env.MOCK_API_URL);
  const product = await api.getProduct(params.handle);

  if (!product) {
    throw new Response(`Product "${params.handle}" not found`, {status: 404});
  }

  const selectedVariant = selectVariant(
    product,
    new URL(request.url).searchParams,
  );
  return {product, selectedVariant};
}

/** The product detail page component. */
export default function ProductPage() {
  const {product, selectedVariant} = useLoaderData<typeof loader>();
  const badge = badgeFor(product, selectedVariant);
  // Put the variant's own image (e.g. a colourway) first when it has one.
  const images = selectedVariant?.image
    ? [
        selectedVariant.image,
        ...product.images.filter((i) => i.id !== selectedVariant.image?.id),
      ]
    : product.images;

  return (
    <div className="product">
      <ProductGallery images={images} title={product.title} />

      <div className="product-main">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/products">All products</Link> / {product.title}
        </nav>
        <p className="product-vendor">{product.vendor}</p>
        <h1>{product.title}</h1>

        {selectedVariant && (
          <div className="product-price-row">
            <Price
              price={selectedVariant.price}
              compareAtPrice={selectedVariant.compareAtPrice}
            />
            {badge && <Badge tone={badge}>{BADGE_LABELS[badge]}</Badge>}
          </div>
        )}

        {selectedVariant && (
          <ProductOptions product={product} selectedVariant={selectedVariant} />
        )}

        {selectedVariant && (
          <AddToCartButton
            merchandiseId={selectedVariant.id}
            disabled={!selectedVariant.availableForSale}
          >
            {selectedVariant.availableForSale ? 'Add to cart' : 'Sold out'}
          </AddToCartButton>
        )}

        <h2 className="product-description-heading">Description</h2>
        <p>{product.description}</p>

        {product.tags.length > 0 && (
          <ul className="product-tags" aria-label="Tags">
            {product.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/**
 * Rendered instead of the page when the loader throws: "Product not found"
 * for 404s, a generic message otherwise (e.g. the API being down).
 */
export function ErrorBoundary({error}: Route.ErrorBoundaryProps) {
  return (
    <RouteError
      error={error}
      notFoundTitle="Product not found"
      backTo="/products"
      backLabel="Browse all products"
    />
  );
}
