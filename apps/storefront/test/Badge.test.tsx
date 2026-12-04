/**
 * Unit tests for `app/components/product/Badge.tsx`: the `badgeFor` decision logic
 * (plain Jest) and the `<Badge>` markup (Enzyme `shallow`).
 */
import {describe, expect, it} from '@jest/globals';
import {shallow} from 'enzyme';
import {Badge, badgeFor} from '~/components/product/Badge';
import {makeProduct, makeVariant, usd} from './fixtures';

describe('badgeFor', () => {
  it('returns null for an in-stock product without discounts', () => {
    expect(badgeFor(makeProduct())).toBeNull();
  });

  it('returns "sold-out" when the product is unavailable', () => {
    expect(badgeFor(makeProduct({availableForSale: false}))).toBe('sold-out');
  });

  it('returns "sale" when any variant has a compare-at price', () => {
    const product = makeProduct({
      variants: [
        makeVariant('S', 'Black'),
        makeVariant('M', 'Black', {compareAtPrice: usd('30.00')}),
      ],
    });
    expect(badgeFor(product)).toBe('sale');
  });

  it('prefers "sold-out" over "sale"', () => {
    const product = makeProduct({
      availableForSale: false,
      variants: [makeVariant('S', 'Black', {compareAtPrice: usd('30.00')})],
    });
    expect(badgeFor(product)).toBe('sold-out');
  });

  describe('with a selected variant', () => {
    it("uses the variant's stock, not the product's", () => {
      const soldOutVariant = makeVariant('S', 'Black', {
        availableForSale: false,
      });
      expect(badgeFor(makeProduct(), soldOutVariant)).toBe('sold-out');
    });

    it("uses the variant's discount only", () => {
      const product = makeProduct({
        variants: [
          makeVariant('S', 'Black', {compareAtPrice: usd('30.00')}),
          makeVariant('M', 'Black'),
        ],
      });
      // The product has a sale variant, but the selected one isn't discounted.
      expect(badgeFor(product, product.variants[1])).toBeNull();
      expect(badgeFor(product, product.variants[0])).toBe('sale');
    });
  });
});

describe('<Badge>', () => {
  it('renders its text with the tone class', () => {
    const wrapper = shallow(<Badge tone="sale">Sale</Badge>);

    expect(wrapper.text()).toBe('Sale');
    expect(wrapper.hasClass('badge')).toBe(true);
    expect(wrapper.hasClass('badge--sale')).toBe(true);
  });
});
