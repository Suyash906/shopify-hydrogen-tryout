/**
 * Unit tests for `app/lib/product-options.ts`: picking a variant from the URL's
 * search params, and building links that switch one option at a time.
 * These are pure functions, so plain Jest is enough (no rendering).
 */
import {describe, expect, it} from '@jest/globals';
import {
  optionSearch,
  selectVariant,
  variantAfterSwitch,
} from '~/lib/product-options';
import {makeProduct, makeVariant} from './fixtures';

describe('selectVariant', () => {
  it('returns the first in-stock variant when the URL sets no options', () => {
    const product = makeProduct({
      variants: [
        makeVariant('S', 'Black', {availableForSale: false}),
        makeVariant('S', 'White'),
        makeVariant('M', 'Black'),
      ],
    });

    expect(selectVariant(product, new URLSearchParams())?.title).toBe(
      'S / White',
    );
  });

  it('returns the variant matching every option in the URL', () => {
    const product = makeProduct();
    const params = new URLSearchParams('?Size=M&Color=White');

    expect(selectVariant(product, params)?.title).toBe('M / White');
  });

  it('matches on the options that are set when only some are in the URL', () => {
    const product = makeProduct();

    expect(
      selectVariant(product, new URLSearchParams('?Color=White'))?.title,
    ).toBe('S / White');
  });

  it('ignores search params that are not product options', () => {
    const product = makeProduct();

    expect(
      selectVariant(product, new URLSearchParams('?utm_source=newsletter'))
        ?.title,
    ).toBe('S / Black');
  });

  it('falls back to the first in-stock variant when nothing matches', () => {
    const product = makeProduct({
      variants: [
        makeVariant('S', 'Black', {availableForSale: false}),
        makeVariant('M', 'Black'),
      ],
    });
    const params = new URLSearchParams('?Size=XXL&Color=Purple');

    expect(selectVariant(product, params)?.title).toBe('M / Black');
  });

  it('returns the first variant when every variant is sold out', () => {
    const product = makeProduct({
      availableForSale: false,
      variants: [
        makeVariant('S', 'Black', {availableForSale: false}),
        makeVariant('M', 'Black', {availableForSale: false}),
      ],
    });

    expect(selectVariant(product, new URLSearchParams())?.title).toBe(
      'S / Black',
    );
  });

  it('returns undefined for a product with no variants', () => {
    const product = makeProduct({variants: []});

    expect(selectVariant(product, new URLSearchParams())).toBeUndefined();
  });
});

describe('optionSearch', () => {
  it('changes the named option and keeps the others', () => {
    const variant = makeVariant('M', 'Black');

    expect(optionSearch(variant, 'Size', 'S')).toBe('?Size=S&Color=Black');
    expect(optionSearch(variant, 'Color', 'White')).toBe('?Size=M&Color=White');
  });

  it('URL-encodes option values', () => {
    const variant = makeVariant('M', 'Black');

    expect(optionSearch(variant, 'Color', 'Navy & Gold')).toBe(
      '?Size=M&Color=Navy+%26+Gold',
    );
  });
});

describe('variantAfterSwitch', () => {
  it('finds the variant with one option switched and the others kept', () => {
    const product = makeProduct();
    const current = product.variants.find((v) => v.title === 'S / Black')!;

    expect(variantAfterSwitch(product, current, 'Size', 'M')?.title).toBe(
      'M / Black',
    );
    expect(variantAfterSwitch(product, current, 'Color', 'White')?.title).toBe(
      'S / White',
    );
  });

  it('returns the variant even when it is sold out, so the UI can say so', () => {
    const product = makeProduct({
      variants: [
        makeVariant('S', 'Black'),
        makeVariant('M', 'Black', {availableForSale: false}),
      ],
    });

    const result = variantAfterSwitch(
      product,
      product.variants[0],
      'Size',
      'M',
    );

    expect(result?.title).toBe('M / Black');
    expect(result?.availableForSale).toBe(false);
  });

  it('returns undefined when that combination does not exist', () => {
    const product = makeProduct({
      variants: [makeVariant('S', 'Black'), makeVariant('M', 'White')],
    });

    expect(
      variantAfterSwitch(product, product.variants[0], 'Size', 'M'),
    ).toBeUndefined();
  });
});
