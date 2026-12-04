/**
 * Route: catch-all (`/*`) for URLs no other route matches. Responds 404 and
 * shows the "Page not found" message inside the normal page layout.
 */
import type {Route} from './+types/$';
import {RouteError} from '~/components/common/RouteError';

/**
 * Always throws a 404 so the response status is correct for browsers and crawlers.
 *
 * @throws A 404 `Response`, rendered by `ErrorBoundary` below.
 */
export function loader({request}: Route.LoaderArgs) {
  throw new Response(`${new URL(request.url).pathname} not found`, {
    status: 404,
  });
}

/** Never rendered: the loader always throws. */
export default function CatchAllPage() {
  return null;
}

/** Shows the "Page not found" message. */
export function ErrorBoundary({error}: Route.ErrorBoundaryProps) {
  return <RouteError error={error} />;
}
