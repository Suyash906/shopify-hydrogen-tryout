/**
 * Unit tests for `app/components/product/ProductOptions.tsx`, rendered with Enzyme
 * `mount` inside a `MemoryRouter` (its option links need a router).
 */
import {describe, expect, it} from '@jest/globals';
import {mount} from 'enzyme';
import {MemoryRouter} from 'react-router';
import type {Product, ProductVariant} from '@hydrogen-tryout/types';
import {ProductOptions} from '~/components/product/ProductOptions';
import {makeProduct, makeVariant} from './fixtures';

/**
 * Mounts the option pickers on a product page URL.
 *
 * @param product - The product being viewed.
 * @param selected - The currently selected variant.
 * @returns The Enzyme wrapper.
 */
function mountOptions(product: Product, selected: ProductVariant) {
  return mount(
    <MemoryRouter initialEntries={[`/products/${product.handle}`]}>
      <ProductOptions product={product} selectedVariant={selected} />
    </MemoryRouter>,
  );
}

/**
 * Finds the option link for one value.
 *
 * @param wrapper - A mounted `ProductOptions`.
 * @param label - The link's accessible label, e.g. `"Size M"`.
 * @returns The matching `<a>` element wrapper.
 */
function optionLink(wrapper: ReturnType<typeof mount>, label: string) {
  return wrapper.find(`a[aria-label="${label}"]`);
}

describe('<ProductOptions>', () => {
  it('renders one group per option with its current value', () => {
    const product = makeProduct();
    const wrapper = mountOptions(product, product.variants[0]!);
    const legends = wrapper.find('legend').map((legend) => legend.text());

    expect(legends).toEqual(['Size: S', 'Color: Black']);
  });

  it('marks the selected values', () => {
    const product = makeProduct();
    const wrapper = mountOptions(product, product.variants[0]!);

    expect(optionLink(wrapper, 'Size S').hasClass('is-selected')).toBe(true);
    expect(optionLink(wrapper, 'Size S').prop('aria-current')).toBe('true');
    expect(optionLink(wrapper, 'Size M').hasClass('is-selected')).toBe(false);
  });

  it('links each value to the URL with only that option changed', () => {
    const product = makeProduct();
    const wrapper = mountOptions(product, product.variants[0]!); // S / Black

    expect(optionLink(wrapper, 'Size M').prop('href')).toBe(
      '/products/classic-tee?Size=M&Color=Black',
    );
    expect(optionLink(wrapper, 'Color White').prop('href')).toBe(
      '/products/classic-tee?Size=S&Color=White',
    );
  });

  it('flags values whose variant is sold out', () => {
    const product = makeProduct({
      variants: [
        makeVariant('S', 'Black'),
        makeVariant('S', 'White'),
        makeVariant('M', 'Black', {availableForSale: false}),
        makeVariant('M', 'White'),
      ],
    });
    const wrapper = mountOptions(product, product.variants[0]!); // S / Black

    const soldOut = optionLink(wrapper, 'Size M (sold out)');
    expect(soldOut.exists()).toBe(true);
    expect(soldOut.hasClass('is-unavailable')).toBe(true);
    // Still a link, so shoppers can view the sold-out variant.
    expect(soldOut.prop('href')).toContain('Size=M');
  });

  it('renders nothing when there is nothing to choose', () => {
    const variant = makeVariant('One size', 'Black');
    const product = makeProduct({
      options: [
        {name: 'Size', values: ['One size']},
        {name: 'Color', values: ['Black']},
      ],
      variants: [variant],
    });

    expect(mountOptions(product, variant).find('fieldset').exists()).toBe(
      false,
    );
  });
});
