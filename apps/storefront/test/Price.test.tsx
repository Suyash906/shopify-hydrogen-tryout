/**
 * Unit tests for `app/components/product/Price.tsx`: the `formatMoney` helper, and the
 * `<Price>` component rendered with Enzyme.
 *
 * Enzyme has two main render modes used here:
 * - `shallow` renders one level deep, without running child components. Fast,
 *   and good for checking what a component outputs itself.
 * - `mount` renders the full tree into jsdom, like a browser would.
 */
import {describe, expect, it} from '@jest/globals';
import {mount, shallow} from 'enzyme';
import {formatMoney, Price} from '~/components/product/Price';
import {usd} from './fixtures';

describe('formatMoney', () => {
  it('formats US dollars with a symbol and two decimals', () => {
    expect(formatMoney(usd('24'))).toBe('$24.00');
    expect(formatMoney(usd('1234.5'))).toBe('$1,234.50');
  });

  it('uses the currency code it is given', () => {
    expect(formatMoney({amount: '19.99', currencyCode: 'EUR'})).toBe('€19.99');
  });
});

describe('<Price> (shallow)', () => {
  it('renders the price without a strike-through when not on sale', () => {
    const wrapper = shallow(<Price price={usd('24.00')} />);

    expect(wrapper.find('.product-price').text()).toBe('$24.00');
    expect(wrapper.find('s')).toHaveLength(0);
    expect(wrapper.find('.product-price-on-sale')).toHaveLength(0);
  });

  it('puts the prefix before the price', () => {
    const wrapper = shallow(<Price price={usd('24.00')} prefix="From " />);

    expect(wrapper.text()).toBe('From $24.00');
  });
});

describe('<Price> (mount)', () => {
  it('is an accessible group labelled "Price"', () => {
    const wrapper = mount(<Price price={usd('24.00')} />);
    const group = wrapper.find('[role="group"]');

    expect(group.prop('aria-label')).toBe('Price');
  });

  it('shows the sale price and strikes through the compare-at price', () => {
    const wrapper = mount(
      <Price price={usd('18.00')} compareAtPrice={usd('24.00')} />,
    );

    const onSale = wrapper.find('.product-price-on-sale');
    expect(onSale).toHaveLength(1);
    expect(onSale.find('span').text()).toBe('$18.00');
    expect(onSale.find('s').text()).toBe('$24.00');
  });

  it('treats a null compare-at price as not on sale', () => {
    const wrapper = mount(<Price price={usd('24.00')} compareAtPrice={null} />);

    expect(wrapper.find('s').exists()).toBe(false);
  });
});
