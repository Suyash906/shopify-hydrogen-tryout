/**
 * Unit tests for `app/components/common/RouteError.tsx`: `describeError` (plain Jest)
 * and the rendered message (Enzyme `mount` inside a `MemoryRouter`, because
 * the component renders a `<Link>`).
 *
 * `~/lib/env` is replaced by `test/stubs/env.ts` (see jest.config.cjs), so
 * `isDev` is `true` here and the developer details render.
 */
import {describe, expect, it} from '@jest/globals';
import {mount} from 'enzyme';
import {MemoryRouter} from 'react-router';
import {RouteError, describeError} from '~/components/common/RouteError';

/**
 * Builds the object React Router passes to an `ErrorBoundary` when a loader
 * throws a `Response`. `isRouteErrorResponse` recognises it by its fields.
 *
 * @param status - HTTP status code.
 * @param data - The response body.
 * @returns A route-error-response-shaped object.
 */
function routeErrorResponse(status: number, data: unknown) {
  return {status, statusText: 'Not Found', internal: false, data};
}

/**
 * Mounts `RouteError` inside a router.
 *
 * @param props - Props for `RouteError`.
 * @returns The Enzyme wrapper.
 */
function mountError(props: React.ComponentProps<typeof RouteError>) {
  return mount(
    <MemoryRouter>
      <RouteError {...props} />
    </MemoryRouter>,
  );
}

describe('describeError', () => {
  it('reads status and text body from a route error response', () => {
    expect(
      describeError(routeErrorResponse(404, 'Product "x" not found')),
    ).toEqual({status: 404, detail: 'Product "x" not found'});
  });

  it('falls back to statusText for non-text bodies', () => {
    expect(describeError(routeErrorResponse(404, {any: 'thing'}))).toEqual({
      status: 404,
      detail: 'Not Found',
    });
  });

  it('treats a thrown Error as a 500', () => {
    expect(describeError(new Error('API down'))).toEqual({
      status: 500,
      detail: 'API down',
    });
  });

  it('handles values that are not errors', () => {
    expect(describeError('oops')).toEqual({
      status: 500,
      detail: 'Unknown error',
    });
  });
});

describe('<RouteError>', () => {
  it('shows the not-found title and recovery link for 404s', () => {
    const wrapper = mountError({
      error: routeErrorResponse(404, 'missing'),
      notFoundTitle: 'Product not found',
      backTo: '/products',
      backLabel: 'Browse all products',
    });

    expect(wrapper.find('h1').text()).toBe('Product not found');
    expect(wrapper.find('a').prop('href')).toBe('/products');
    expect(wrapper.find('a').text()).toBe('Browse all products');
  });

  it('shows a generic title for other errors', () => {
    const wrapper = mountError({error: new Error('API down')});

    expect(wrapper.find('h1').text()).toBe('Something went wrong');
    expect(wrapper.find('a').prop('href')).toBe('/');
  });

  it('shows developer details in development', () => {
    const wrapper = mountError({error: new Error('API down')});

    expect(wrapper.find('.route-error-detail').text()).toBe('500: API down');
  });
});
