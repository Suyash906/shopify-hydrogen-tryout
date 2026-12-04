/**
 * Component: a product tile (image, badge, title, price) linking to the
 * product page. Used in every product grid.
 */
import {Link} from 'react-router';
import type {Product} from '@hydrogen-tryout/types';
import {Badge, BADGE_LABELS, badgeFor} from '~/components/product/Badge';
import {Price} from '~/components/product/Price';

/**
 * Renders one product in a grid. Shows "From $X" when variants have
 * different prices, a "Sale" badge when any variant is discounted, and a
 * "Sold out" badge when no variant is in stock.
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
  const badge = badgeFor(product);

  return (
    // prefetch="intent" starts loading the product page's data on hover.
    <Link
      className="product-item"
      prefetch="intent"
      to={`/products/${product.handle}`}
    >
      <div className="product-item-media">
        {image && (
          <img
            src={image.url}
            alt={image.altText ?? product.title}
            width={image.width}
            height={image.height}
            loading={loading}
          />
        )}
        {badge && <Badge tone={badge}>{BADGE_LABELS[badge]}</Badge>}
      </div>
      <h4>{product.title}</h4>
      <small>
        <Price
          price={minVariantPrice}
          compareAtPrice={compareAtPrice}
          prefix={hasPriceRange ? 'From ' : undefined}
        />
      </small>
    </Link>
  );
}
