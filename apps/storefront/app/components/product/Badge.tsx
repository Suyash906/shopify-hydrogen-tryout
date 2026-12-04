/**
 * Component: small label such as "Sale" or "Sold out", shown on product cards
 * and the product page.
 */
import type {Product, ProductVariant} from '@hydrogen-tryout/types';

/** Visual style of a badge. */
export type BadgeTone = 'sale' | 'sold-out';

/**
 * A small coloured label.
 *
 * @param props.tone - Selects the colour (`badge--sale` or `badge--sold-out` in app.css).
 * @param props.children - The label text.
 */
export function Badge({
  tone,
  children,
}: {
  tone: BadgeTone;
  children: React.ReactNode;
}) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

/**
 * Decides which badge, if any, to show. "Sold out" wins over "Sale", since a
 * discount doesn't matter if you can't buy the item.
 *
 * @param product - Used for overall availability.
 * @param variant - When given (product page), its own stock and price decide;
 *   otherwise (product card) any discounted variant counts as a sale.
 * @returns The badge tone, or `null` for no badge.
 */
export function badgeFor(
  product: Product,
  variant?: ProductVariant,
): BadgeTone | null {
  if (variant ? !variant.availableForSale : !product.availableForSale) {
    return 'sold-out';
  }
  const onSale = variant
    ? variant.compareAtPrice !== null
    : product.variants.some((v) => v.compareAtPrice !== null);
  return onSale ? 'sale' : null;
}

/** Text shown for each badge tone. */
export const BADGE_LABELS: Record<BadgeTone, string> = {
  sale: 'Sale',
  'sold-out': 'Sold out',
};
