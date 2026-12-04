/**
 * Unit tests for `app/components/product/ProductCard.tsx`, rendered with Enzyme `mount`.
 *
 * `ProductCard` renders a React Router `<Link>`, which only works inside a
 * router. In the real app the framework provides one; in tests we wrap the card
 * in a `MemoryRouter`, a router that keeps its URL in memory instead of the
 * browser's address bar.
 */
import {describe, expect, it} from '@jest/globals';
import {mount} from 'enzyme';
import {MemoryRouter} from 'react-router';
import type {Product} from '@hydrogen-tryout/types';
import {ProductCard} from '~/components/product/ProductCard';
import {makeProduct, makeVariant, usd} from './fixtures';

/**
 * Mounts a `ProductCard` inside a `MemoryRouter`.
 *
 * @param product - The product to show.
 * @param loading - Optional image loading strategy, passed through to the card.
 * @returns The Enzyme wrapper for the whole tree.
 */
function mountCard(product: Product, loading?: 'eager' | 'lazy') {
  return mount(
    <MemoryRouter>
      <ProductCard product={product} loading={loading} />
    </MemoryRouter>,
  );
}

describe('<ProductCard>', () => {
  it('links to the product page by handle', () => {
    const wrapper = mountCard(makeProduct());

    expect(wrapper.find('a').prop('href')).toBe('/products/classic-tee');
  });

  it('shows the title and the featured image', () => {
    const wrapper = mountCard(makeProduct());
    const img = wrapper.find('img');

    expect(wrapper.find('h4').text()).toBe('Classic Tee');
    expect(img.prop('src')).toBe('https://example.com/images/classic-tee.jpg');
    expect(img.prop('alt')).toBe('A black cotton T-shirt');
    expect(img.prop('width')).toBe(800);
    expect(img.prop('height')).toBe(1000);
  });

  it('uses the product title as alt text when the image has none', () => {
    const product = makeProduct();
    product.featuredImage = {...product.featuredImage!, altText: null};

    expect(mountCard(product).find('img').prop('alt')).toBe('Classic Tee');
  });

  it('renders no image when the product has none', () => {
    const wrapper = mountCard(makeProduct({featuredImage: null}));

    expect(wrapper.find('img').exists()).toBe(false);
  });

  it('shows a single price without a prefix when all variants cost the same', () => {
    const wrapper = mountCard(makeProduct());

    expect(wrapper.find('.product-price').text()).toBe('$24.00');
  });

  it('prefixes "From " when variant prices differ', () => {
    const product = makeProduct({
      priceRange: {
        minVariantPrice: usd('20.00'),
        maxVariantPrice: usd('28.00'),
      },
    });

    expect(mountCard(product).find('.product-price').text()).toBe(
      'From $20.00',
    );
  });

  it("strikes through the first variant's compare-at price when on sale", () => {
    const product = makeProduct({
      priceRange: {
        minVariantPrice: usd('18.00'),
        maxVariantPrice: usd('18.00'),
      },
      variants: [
        makeVariant('S', 'Black', {
          price: usd('18.00'),
          compareAtPrice: usd('24.00'),
        }),
      ],
    });

    expect(mountCard(product).find('s').text()).toBe('$24.00');
  });

  it('shows a "Sold out" badge, and still the price, when unavailable', () => {
    const wrapper = mountCard(makeProduct({availableForSale: false}));

    expect(wrapper.find('.badge--sold-out').text()).toBe('Sold out');
    expect(wrapper.find('.product-price').text()).toBe('$24.00');
  });

  it('shows a "Sale" badge when any variant is discounted', () => {
    const product = makeProduct({
      variants: [
        makeVariant('S', 'Black', {compareAtPrice: usd('30.00')}),
        makeVariant('M', 'Black'),
      ],
    });

    expect(mountCard(product).find('.badge--sale').text()).toBe('Sale');
  });

  it('shows no badge for a regular in-stock product', () => {
    expect(mountCard(makeProduct()).find('.badge').exists()).toBe(false);
  });

  it('lazy-loads the image by default', () => {
    expect(mountCard(makeProduct()).find('img').prop('loading')).toBe('lazy');
  });

  it('loads the image eagerly when asked', () => {
    expect(mountCard(makeProduct(), 'eager').find('img').prop('loading')).toBe(
      'eager',
    );
  });
});
