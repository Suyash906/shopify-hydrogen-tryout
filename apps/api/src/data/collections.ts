/**
 * Mock collections served by `/api/collections`. Each collection lists its
 * products by handle; the route joins them with the catalogue at request time.
 */
import type { Collection } from '@hydrogen-tryout/types';
import { placeholderImage } from './factory';

/** A collection plus the handles of the products it contains, in display order. */
export interface CollectionRecord extends Collection {
  productHandles: string[];
}

/** Every collection in the mock store. */
export const collections: CollectionRecord[] = [
  {
    id: 'collection-1',
    handle: 'apparel',
    title: 'Apparel',
    description: 'Tees, hoodies and jackets for every day.',
    image: placeholderImage('collection-apparel', 'Apparel collection'),
    productHandles: ['classic-tee', 'everyday-hoodie', 'denim-jacket'],
  },
  {
    id: 'collection-2',
    handle: 'sale',
    title: 'On Sale',
    description: 'Limited-time discounts on selected favourites.',
    image: placeholderImage('collection-sale', 'Sale collection'),
    productHandles: ['canvas-sneakers', 'aviator-sunglasses'],
  },
];
