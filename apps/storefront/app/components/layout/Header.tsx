/**
 * Component: site header with the store name, main navigation (built from the
 * mock API's collections), and the account, search and cart controls.
 */
import {Suspense} from 'react';
import {Await, NavLink, useAsyncValue} from 'react-router';
import {
  type CartViewPayload,
  useAnalytics,
  useOptimisticCart,
} from '@shopify/hydrogen';
import type {CartApiQueryFragment} from 'storefrontapi.generated';
import {useAside} from '~/components/layout/Aside';
import {STORE_NAME, type NavItem} from '~/lib/navigation';

interface HeaderProps {
  /** Main navigation links, from `buildNavItems`. */
  navItems: NavItem[];
  /** The cart (still Shopify's mock.shop cart until the cart milestone). */
  cart: Promise<CartApiQueryFragment | null>;
  /** Whether a customer is signed in, resolved after the first render. */
  isLoggedIn: Promise<boolean>;
}

type Viewport = 'desktop' | 'mobile';

/**
 * The site header.
 *
 * @param props.navItems - Links for the main navigation.
 * @param props.cart - Pending cart, used for the item count.
 * @param props.isLoggedIn - Pending sign-in state, for the "Account"/"Sign in" link.
 */
export function Header({navItems, isLoggedIn, cart}: HeaderProps) {
  return (
    <header className="header">
      <NavLink prefetch="intent" to="/" style={activeLinkStyle} end>
        <strong>{STORE_NAME}</strong>
      </NavLink>
      <HeaderMenu navItems={navItems} viewport="desktop" />
      <HeaderCtas isLoggedIn={isLoggedIn} cart={cart} />
    </header>
  );
}

/**
 * The main navigation links. Rendered inline on desktop and inside the
 * slide-out menu on mobile.
 *
 * @param props.navItems - Links to show.
 * @param props.viewport - `"desktop"` or `"mobile"`; mobile adds a "Home" link
 *   and closes the slide-out menu when a link is clicked.
 */
export function HeaderMenu({
  navItems,
  viewport,
}: {
  navItems: NavItem[];
  viewport: Viewport;
}) {
  const className = `header-menu-${viewport}`;
  const {close} = useAside();

  return (
    <nav className={className} role="navigation">
      {viewport === 'mobile' && (
        <NavLink
          end
          onClick={close}
          prefetch="intent"
          style={activeLinkStyle}
          to="/"
        >
          Home
        </NavLink>
      )}
      {navItems.map((item) => (
        <NavLink
          className="header-menu-item"
          end
          key={item.url}
          onClick={close}
          prefetch="intent"
          style={activeLinkStyle}
          to={item.url}
        >
          {item.title}
        </NavLink>
      ))}
    </nav>
  );
}

/** Account, search and cart controls on the right of the header. */
function HeaderCtas({
  isLoggedIn,
  cart,
}: Pick<HeaderProps, 'isLoggedIn' | 'cart'>) {
  return (
    <nav className="header-ctas" role="navigation">
      <HeaderMenuMobileToggle />
      <NavLink prefetch="intent" to="/account" style={activeLinkStyle}>
        <Suspense fallback="Sign in">
          <Await resolve={isLoggedIn} errorElement="Sign in">
            {(isLoggedIn) => (isLoggedIn ? 'Account' : 'Sign in')}
          </Await>
        </Suspense>
      </NavLink>
      <SearchToggle />
      <CartToggle cart={cart} />
    </nav>
  );
}

/** Hamburger button that opens the mobile menu (hidden on desktop by CSS). */
function HeaderMenuMobileToggle() {
  const {open} = useAside();
  return (
    <button
      className="header-menu-mobile-toggle reset"
      onClick={() => open('mobile')}
    >
      <h3>☰</h3>
    </button>
  );
}

/** Button that opens the search panel. */
function SearchToggle() {
  const {open} = useAside();
  return (
    <button className="reset" onClick={() => open('search')}>
      Search
    </button>
  );
}

/**
 * Cart link showing the item count. Opens the cart panel instead of
 * navigating, and reports a `cart_viewed` analytics event.
 *
 * @param props.count - Number of items in the cart.
 */
function CartBadge({count}: {count: number}) {
  const {open} = useAside();
  const {publish, shop, cart, prevCart} = useAnalytics();

  return (
    <a
      href="/cart"
      onClick={(e) => {
        e.preventDefault();
        open('cart');
        publish('cart_viewed', {
          cart,
          prevCart,
          shop,
          url: window.location.href || '',
        } as CartViewPayload);
      }}
    >
      Cart <span aria-label={`(items: ${count})`}>{count}</span>
    </a>
  );
}

/** Shows a 0 count until the cart Promise resolves, then the real count. */
function CartToggle({cart}: Pick<HeaderProps, 'cart'>) {
  return (
    <Suspense fallback={<CartBadge count={0} />}>
      <Await resolve={cart}>
        <CartBanner />
      </Await>
    </Suspense>
  );
}

/** Reads the resolved cart and applies pending (optimistic) cart changes. */
function CartBanner() {
  const originalCart = useAsyncValue() as CartApiQueryFragment | null;
  const cart = useOptimisticCart(originalCart);
  return <CartBadge count={cart?.totalQuantity ?? 0} />;
}

/**
 * Style for navigation links: bold when on that page, grey while it loads.
 *
 * @param state - Provided by `NavLink`.
 * @returns Inline style object.
 */
function activeLinkStyle({
  isActive,
  isPending,
}: {
  isActive: boolean;
  isPending: boolean;
}) {
  return {
    fontWeight: isActive ? 'bold' : undefined,
    color: isPending ? 'grey' : 'black',
  };
}
