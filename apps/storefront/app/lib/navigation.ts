/**
 * Builds the site's main navigation from the mock API's collections, so new
 * collections show up in the header without code changes.
 */
import type {Collection} from '@hydrogen-tryout/types';

/** The store name shown in the header and footer. */
export const STORE_NAME = 'Hydrogen Tryout';

/** One link in the main navigation. */
export interface NavItem {
  /** Link text, e.g. `"Apparel"`. */
  title: string;
  /** Site-relative URL, e.g. `"/collections/apparel"`. */
  url: string;
}

/**
 * Creates the header links: "All products", one link per collection, then
 * "Collections".
 *
 * @param collections - Collections from the API. Pass `[]` if the API is down;
 *   the static links still work.
 * @returns The navigation items, in display order.
 */
export function buildNavItems(collections: Collection[]): NavItem[] {
  return [
    {title: 'All products', url: '/products'},
    ...collections.map((collection) => ({
      title: collection.title,
      url: `/collections/${collection.handle}`,
    })),
    {title: 'Collections', url: '/collections'},
  ];
}
