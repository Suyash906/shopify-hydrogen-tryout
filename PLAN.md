# Shopify Hydrogen Tryout: Plan

## Goal

A simple storefront built with Shopify Hydrogen (React + TypeScript) that reads its
product data from a small Node.js + TypeScript API. That API returns mocked JSON for
now. Later it can proxy the real Shopify Storefront API.

## Tech stack

| Layer        | Choice                                                            |
| ------------ | ----------------------------------------------------------------- |
| Storefront   | Shopify Hydrogen (React Router v7 based), React, TypeScript, Vite |
| Styling      | Tailwind CSS (comes with the Hydrogen template)                   |
| Mock API     | Node.js 22 + Express + TypeScript (run with `tsx` in dev)         |
| Shared types | `packages/types`: TS interfaces used by both apps                 |
| Workspace    | npm workspaces (monorepo)                                         |
| Tooling      | ESLint, Prettier, Vitest                                          |

## Folder structure

```
shopify-hydrogen-tryout/
├── apps/
│   ├── storefront/          # Hydrogen app
│   │   ├── app/
│   │   │   ├── routes/
│   │   │   │   ├── _index.tsx              # Home: featured products
│   │   │   │   ├── products._index.tsx     # Product list
│   │   │   │   ├── products.$handle.tsx    # Product detail
│   │   │   │   └── cart.tsx                # Simple cart (later)
│   │   │   ├── components/                 # ProductCard, Header, Layout
│   │   │   └── lib/api.server.ts                  # fetch wrapper for the mock API
│   │   └── .env                            # MOCK_API_URL=http://localhost:4000
│   └── api/                 # Node mock API
│       ├── src/
│       │   ├── index.ts                    # Express bootstrap, CORS, port 4000
│       │   ├── routes/products.ts
│       │   ├── routes/collections.ts
│       │   └── data/                       # products.ts, collections.ts (typed fixtures)
│       └── tsconfig.json
├── packages/types/src/index.ts             # Product, Collection, Image, Money
├── package.json                            # workspaces + root scripts
└── PLAN.md
```

## Mock API endpoints (Node)

| Method | Path                         | Returns                        |
| ------ | ---------------------------- | ------------------------------ |
| GET    | /api/health                  | `{ status: "ok" }`             |
| GET    | /api/products                | list of products (`?limit=`)   |
| GET    | /api/products/:handle        | one product, or 404            |
| GET    | /api/collections             | list of collections            |
| GET    | /api/collections/:handle     | collection with its products   |
| POST   | /api/carts                   | create a cart (optional lines) |
| GET    | /api/carts/:id               | one cart, or 404               |
| POST   | /api/carts/:id/lines         | add lines (merges variants)    |
| PATCH  | /api/carts/:id/lines         | set quantities (0 removes)     |
| DELETE | /api/carts/:id/lines/:lineId | remove a line                  |

The response shapes loosely follow Shopify's Storefront API (`id`, `handle`, `title`,
`description`, `featuredImage { url, altText }`,
`priceRange { minVariantPrice { amount, currencyCode } }`, `variants`). That keeps the
later switch to real Shopify data small. Use placeholder image URLs (e.g. https://picsum.photos).

## How the pieces connect

```
Browser → Hydrogen route loader (server side) → lib/api.server.ts
        → fetch(MOCK_API_URL + /api/...) → Express mock API → data/*.ts
```

Hydrogen loaders run on the server, so the browser never calls the Node API directly.

## Milestones

1. **Workspace setup**: root `package.json` with npm workspaces, shared
   `tsconfig.base.json`, Prettier/ESLint.
2. **Scaffold Hydrogen**: `npm create @shopify/hydrogen@latest` into `apps/storefront`
   (choose TypeScript, Tailwind, and "use mock.shop" so it runs with no Shopify store).
3. **Shared types**: define `Product`, `Collection`, `Money`, `Image` in `packages/types`.
4. **Mock API**: Express + TS app in `apps/api`, typed TS fixtures (about 8 products and
   2 collections), the endpoints above, CORS on, port 4000.
5. **Wire the storefront to the mock API**: `lib/api.server.ts` (the `.server` suffix keeps it out of the browser bundle) reads `MOCK_API_URL` from the
   env; loaders for home, product list and product detail call it.
6. **UI** (done): Header/Layout, ProductCard grid, product detail page with variant selector,
   404 and error boundaries.
7. **Dev scripts** (done): root `npm run dev` starts both apps with `concurrently`.
8. **Tests**: Vitest + supertest for the API (done). Jest + Enzyme for the storefront in `apps/storefront/test/` (done for `lib/api.server.ts`, `lib/product-options.ts`, `Price`, `ProductCard`); extend as UI grows.
9. **Cart** (done): carts on the mock API, cart id in the session cookie, `/cart` form
   action with optimistic UI. **(Later)** switch to the real Storefront API
   (storefront client + GraphQL) by replacing `lib/api.server.ts`, and deploy to Oxygen.

## Running locally (after setup)

```bash
npm install
npm run dev   # storefront http://localhost:3000, API http://localhost:4000
```

## Verification

- `curl localhost:4000/api/products` returns JSON
- The home page lists the mock products
- `/products/<handle>` renders details; an unknown handle shows the 404 page
- `npm test` and `npm run typecheck` pass
