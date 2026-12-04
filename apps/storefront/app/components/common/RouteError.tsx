/**
 * Component: friendly error message used by every route's `ErrorBoundary`.
 * Shows "not found" for 404s and a generic message for anything else.
 * Technical details are only shown in development.
 */
import {isRouteErrorResponse, Link} from 'react-router';
import {isDev} from '~/lib/env';

/**
 * Pulls a status code and a developer-facing message out of whatever a route threw.
 *
 * @param error - The value from the `ErrorBoundary` props or `useRouteError()`.
 * @returns The HTTP status (500 when unknown) and a detail message.
 */
export function describeError(error: unknown): {
  status: number;
  detail: string;
} {
  // A `Response` thrown by a loader arrives as a "route error response".
  if (isRouteErrorResponse(error)) {
    const detail =
      typeof error.data === 'string' ? error.data : error.statusText;
    return {status: error.status, detail};
  }
  if (error instanceof Error) return {status: 500, detail: error.message};
  return {status: 500, detail: 'Unknown error'};
}

/**
 * Renders an error page body.
 *
 * @param props.error - What the route threw.
 * @param props.notFoundTitle - Heading for 404s, e.g. "Product not found".
 * @param props.backTo - Where the recovery link points. Defaults to the home page.
 * @param props.backLabel - Text of the recovery link.
 */
export function RouteError({
  error,
  notFoundTitle = 'Page not found',
  backTo = '/',
  backLabel = 'Back to the home page',
}: {
  error: unknown;
  notFoundTitle?: string;
  backTo?: string;
  backLabel?: string;
}) {
  const {status, detail} = describeError(error);
  const isNotFound = status === 404;

  return (
    <div className="route-error">
      <h1>{isNotFound ? notFoundTitle : 'Something went wrong'}</h1>
      <p>
        {isNotFound
          ? "We couldn't find what you were looking for."
          : 'We could not load this page. Please try again in a moment.'}
      </p>
      {/* Details such as the API URL help while developing but shouldn't reach shoppers. */}
      {isDev && (
        <pre className="route-error-detail">
          {status}: {detail}
        </pre>
      )}
      <Link to={backTo}>{backLabel}</Link>
    </div>
  );
}
