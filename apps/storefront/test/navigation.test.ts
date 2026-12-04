/**
 * Unit tests for `app/lib/navigation.ts`.
 */
import {describe, expect, it} from '@jest/globals';
import type {Collection} from '@hydrogen-tryout/types';
import {buildNavItems} from '~/lib/navigation';

/**
 * Builds a minimal collection.
 *
 * @param handle - URL handle, e.g. `"sale"`.
 * @param title - Display name, e.g. `"On Sale"`.
 * @returns A `Collection`.
 */
function collection(handle: string, title: string): Collection {
  return {id: handle, handle, title, description: '', image: null};
}

describe('buildNavItems', () => {
  it('lists all products, each collection, then the collections index', () => {
    expect(
      buildNavItems([
        collection('apparel', 'Apparel'),
        collection('sale', 'On Sale'),
      ]),
    ).toEqual([
      {title: 'All products', url: '/products'},
      {title: 'Apparel', url: '/collections/apparel'},
      {title: 'On Sale', url: '/collections/sale'},
      {title: 'Collections', url: '/collections'},
    ]);
  });

  it('keeps the static links when there are no collections', () => {
    expect(buildNavItems([])).toEqual([
      {title: 'All products', url: '/products'},
      {title: 'Collections', url: '/collections'},
    ]);
  });
});
