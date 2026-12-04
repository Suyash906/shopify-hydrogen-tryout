/**
 * Component: a product tile (image, title, price) linking to the product page.
 * Used in every product grid.
 */
import {Link} from 'react-router';
import type {Product} from '@hydrogen-tryout/types';
import {Price} from '~/components/Price';

/**
 * Renders one product in a grid. Shows "From $X" when variants have
 * different prices, and "Sold out" when no variant is in stock.
 *
 * @param props.product - The product to show.
 * @param props.loading - Image loading strategy. Use `"eager"` for cards
 *   visible on first paint, so the browser doesn't delay them.
 */
export function ProductCard({
  product,
  loading = 'lazy',
}: {
  product: Product;
  loading?: 'eager' | 'lazy';
}) {
  const {minVariantPrice, maxVariantPrice} = product.priceRange;
  const hasPriceRange = minVariantPrice.amount !== maxVariantPrice.amount;
  // A product's sale price is shown on its first variant; enough for a card.
  const compareAtPrice = product.variants[0]?.compareAtPrice ?? null;
  const image = product.featuredImage;

  return (
    // prefetch="intent" starts loading the product page's data on hover.
    <Link
      className="product-item"
      prefetch="intent"
      to={`/products/${product.handle}`}
    >
      {image && (
        <img
          src={image.url}
          alt={image.altText ?? product.title}
          width={image.width}
          height={image.height}
          loading={loading}
        />
      )}
      <h4>{product.title}</h4>
      <small>
        {product.availableForSale ? (
          <Price
            price={minVariantPrice}
            compareAtPrice={compareAtPrice}
            prefix={hasPriceRange ? 'From ' : undefined}
          />
        ) : (
          'Sold out'
        )}
      </small>
    </Link>
  );
}
