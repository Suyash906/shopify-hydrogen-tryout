/**
 * Route: product detail page (`/products/:handle`), with data from the Node mock API.
 *
 * The selected variant is driven by URL search params (`?Size=M&Color=Black`).
 * Option buttons are plain links, so choosing an option re-runs the loader and
 * the server renders the matching price and stock state.
 */
import {isRouteErrorResponse, Link, useLoaderData} from 'react-router';
import type {Product, ProductVariant} from '@hydrogen-tryout/types';
import type {Route} from './+types/products.$handle';
import {createApiClient} from '~/lib/api.server';
import {
  optionSearch,
  selectVariant,
  variantAfterSwitch,
} from '~/lib/product-options';
import {Price} from '~/components/Price';

export const meta: Route.MetaFunction = ({data}) => {
  return [
    {title: `Hydrogen | ${data?.product.title ?? 'Product'}`},
    {rel: 'canonical', href: `/products/${data?.product.handle ?? ''}`},
  ];
};

/**
 * Loads one product and works out which variant the URL selects.
 *
 * @param args - React Router loader arguments: `params.handle` comes from the
 *   URL, and `context.env` holds `MOCK_API_URL`.
 * @returns The product and the selected variant.
 * @throws A 404 `Response` when no product has this handle; React Router turns
 *   it into the error boundary below with a "not found" message.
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
  const image = selectedVariant?.image ?? product.featuredImage;

  return (
    <div className="product">
      <div className="product-image">
        {image && (
          <img
            src={image.url}
            alt={image.altText ?? product.title}
            width={image.width}
            height={image.height}
          />
        )}
      </div>

      <div className="product-main">
        <h1>{product.title}</h1>
        <p>{product.vendor}</p>

        {selectedVariant && (
          <Price
            price={selectedVariant.price}
            compareAtPrice={selectedVariant.compareAtPrice}
          />
        )}
        <br />

        {selectedVariant && (
          <ProductOptions product={product} selectedVariant={selectedVariant} />
        )}

        {/* The cart is a later milestone; this only shows stock status for now. */}
        <button type="button" disabled>
          {selectedVariant?.availableForSale
            ? 'Add to cart (coming soon)'
            : 'Sold out'}
        </button>
        <br />
        <br />

        <p>
          <strong>Description</strong>
        </p>
        <p>{product.description}</p>
      </div>
    </div>
  );
}

/**
 * Option pickers (Size, Color, ...). Each value is a link to the same page with
 * that option changed. Values whose variant is out of stock are greyed out but
 * still clickable, so shoppers can see the price and the "Sold out" state.
 *
 * @param props.product - The product being viewed.
 * @param props.selectedVariant - The variant currently selected via the URL.
 */
function ProductOptions({
  product,
  selectedVariant,
}: {
  product: Product;
  selectedVariant: ProductVariant;
}) {
  // A product with a single value per option has nothing to choose.
  if (product.options.every((option) => option.values.length <= 1)) return null;

  return (
    <div>
      {product.options.map((option) => {
        const current = selectedVariant.selectedOptions.find(
          (selected) => selected.name === option.name,
        )?.value;

        return (
          <div className="product-options" key={option.name}>
            <h5>{option.name}</h5>
            <div className="product-options-grid">
              {option.values.map((value) => {
                const target = variantAfterSwitch(
                  product,
                  selectedVariant,
                  option.name,
                  value,
                );
                const isSelected = value === current;
                return (
                  <Link
                    key={value}
                    className="product-options-item"
                    to={optionSearch(selectedVariant, option.name, value)}
                    // Update the URL in place instead of adding a history entry
                    // per click, and keep the scroll position.
                    replace
                    preventScrollReset
                    aria-current={isSelected ? 'true' : undefined}
                    style={{
                      border: isSelected
                        ? '1px solid black'
                        : '1px solid transparent',
                      opacity: target?.availableForSale ? 1 : 0.3,
                    }}
                  >
                    {value}
                  </Link>
                );
              })}
            </div>
            <br />
          </div>
        );
      })}
    </div>
  );
}

/**
 * Rendered instead of the page when the loader throws: a friendly "not found"
 * for 404s, and a generic message for anything else (e.g. the API being down).
 */
export function ErrorBoundary({error}: Route.ErrorBoundaryProps) {
  // A `Response` thrown by the loader arrives here as a "route error response".
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <div className="product">
      <div>
        <h1>{isNotFound ? 'Product not found' : 'Something went wrong'}</h1>
        <p>
          {isNotFound
            ? "We couldn't find that product."
            : 'We could not load this product. Please try again later.'}
        </p>
        <Link to="/products">Browse all products</Link>
      </div>
    </div>
  );
}
