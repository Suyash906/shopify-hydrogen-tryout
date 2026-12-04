/**
 * Route: `/collections/all`. Shopify themes conventionally list every product
 * here; this storefront keeps that list at `/products`, so redirect there.
 */
import {redirect} from 'react-router';

/**
 * Permanently redirects to the product list.
 *
 * @returns A 301 redirect `Response` to `/products`.
 */
export function loader() {
  return redirect('/products', 301);
}
