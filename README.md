# Hydrogen Tryout

A small storefront built with [Shopify Hydrogen](https://shopify.dev/docs/storefronts/headless/hydrogen)
(React Router 7, React 18, TypeScript) that gets its catalogue and cart from a **Node.js + Express mock API**
instead of a real Shopify store. It's a learning project: the code is heavily commented, and the mock API
uses Shopify Storefront API field names, so switching to real Shopify data later means replacing one module.

![Home page](docs/screenshots/home.jpg)

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Mock API](#mock-api)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Known limitations](#known-limitations)

## Features

- **Catalogue from the mock API**: home page, product list, collection pages and header navigation.
- **Product page**: image gallery, a variant picker whose state is kept in the URL (`?Size=M&Color=Black`),
  and Sale / Sold out badges. Sold-out options are struck through but can still be viewed.
- **Cart**: add, change quantity and remove; a slide-out drawer and a `/cart` page. It works without
  JavaScript (plain form posts) and updates instantly when JavaScript has loaded (optimistic UI).
- **Error pages**: "not found" pages per route (with a 404 status) and a clear message when the API is down.
  Technical details are shown only in development.
- **Tests**: 39 API tests (Vitest + supertest) and 104 storefront tests (Jest + Enzyme).

## Screenshots

| Product list                                                                  | Product page                                                                           |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| ![All products, with Sale and Sold out badges](docs/screenshots/products.jpg) | ![Product page with gallery, sale price and size picker](docs/screenshots/product.jpg) |

| Cart drawer (opens after "Add to cart")                         | Cart page                                             |
| --------------------------------------------------------------- | ----------------------------------------------------- |
| ![Cart drawer with two items](docs/screenshots/cart-drawer.jpg) | ![Cart page with subtotal](docs/screenshots/cart.png) |

| Not found                                                 |
| --------------------------------------------------------- |
| ![Product not found page](docs/screenshots/not-found.png) |

## Architecture

The repo is an npm-workspaces monorepo with two apps and one shared package:

```mermaid
flowchart LR
  browser["Browser"]

  subgraph storefront["apps/storefront: Hydrogen (MiniOxygen worker, port 3000)"]
    routes["Route loaders and actions<br/>(server side)"]
    client["lib/api.server.ts<br/>the only API client"]
    session[("Session cookie<br/>stores cartId")]
  end

  subgraph api["apps/api: Express (port 4000)"]
    endpoints["/api/products<br/>/api/collections<br/>/api/carts"]
    fixtures[("Typed fixtures<br/>src/data/*.ts")]
    carts[("In-memory<br/>cart store")]
  end

  types["packages/types<br/>shared TypeScript types"]
  mockshop["mock.shop<br/>(template pages only)"]

  browser -- "HTML + data,<br/>form posts" --> routes
  routes --> client
  routes <--> session
  client -- "fetch JSON<br/>(MOCK_API_URL)" --> endpoints
  endpoints --> fixtures
  endpoints --> carts
  routes -. "search, blogs,<br/>policies, footer" .-> mockshop
  types -. "imported by" .-> storefront
  types -. "imported by" .-> api
```

- **The browser never calls the API directly.** React Router loaders and actions run on the server and call
  the mock API through `app/lib/api.server.ts`. The `.server` suffix keeps that module out of the browser
  bundle, so the build itself enforces this rule.
- **Shared types.** `packages/types` defines `Product`, `Collection`, `Cart` and the request/response shapes.
  Both apps import it, so the compiler catches any mismatch between what the API sends and what the
  storefront expects. The package has no build step: Vite and `tsx` read its TypeScript source directly.
- **Cart.** Carts live on the API, as they do on Shopify. The storefront's session cookie stores only the
  cart id. Carts are kept in memory, so restarting the API empties them; the storefront then forgets the
  stale id and starts a new cart on the next add.
- **Template leftovers.** Search, blogs, policies, account and the footer still come from
  [mock.shop](https://mock.shop), Shopify's public demo store, through the Hydrogen template's original code.

### How "Add to cart" works

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant S as Storefront (/cart action)
  participant A as Mock API

  B->>S: POST /cart (intent=add, merchandiseId)
  Note over B: With JS, a fetcher submits in the background<br/>and the header count updates immediately
  alt Session has a cartId
    S->>A: POST /api/carts/:id/lines
  else No cart yet, or the API restarted
    S->>A: POST /api/carts (with the line)
    S->>S: Save the new cartId in the session
  end
  A-->>S: { cart } or 400 { error } (e.g. sold out)
  S-->>B: Cart + Set-Cookie (status 400 with a message on errors)
  Note over B: Root loader reloads, the header badge updates,<br/>the cart drawer opens
```

Every cart change (`add`, `update`, `remove`) is a form POST to `/cart` with an `intent` field (see
`app/lib/cart.ts`). Plain HTML forms work before JavaScript loads. Afterwards, `useOptimisticCart` applies
pending changes so the UI responds before the server does.

## Getting started

Requirements: **Node 22** (see `.nvmrc`), npm, and a macOS, Linux or WSL shell (the storefront scripts use
POSIX shell syntax).

```bash
git clone git@github.com:Suyash906/shopify-hydrogen-tryout.git
cd shopify-hydrogen-tryout
npm install

# Storefront environment variables
cp apps/storefront/.env.example apps/storefront/.env
# then set SESSION_SECRET in apps/storefront/.env to any random string

npm run dev
```

- Storefront: http://localhost:3000
- Mock API: http://localhost:4000/api/health

`npm run dev` starts both apps with `concurrently`; Ctrl+C stops both. To run one at a time, use
`npm run dev:api` or `npm run dev:web` (for another port: `npm run dev:web -- --port 3100`).

### Environment variables (`apps/storefront/.env`)

| Variable         | Purpose                                                       |
| ---------------- | ------------------------------------------------------------- |
| `SESSION_SECRET` | Signs the session cookie that holds the cart id.              |
| `MOCK_API_URL`   | Base URL of the mock API, `http://localhost:4000` by default. |

The API reads `PORT` (default `4000`).

## Scripts

Run from the repo root:

| Command                           | What it does                                                  |
| --------------------------------- | ------------------------------------------------------------- |
| `npm run dev`                     | API and storefront together, with labelled output             |
| `npm run build`                   | Production build of every workspace that has a build          |
| `npm test`                        | Vitest in `apps/api`, then Jest + Enzyme in `apps/storefront` |
| `npm run typecheck`               | `tsc --noEmit` in every workspace                             |
| `npm run lint`                    | ESLint at the root and in each workspace                      |
| `npm run format` / `format:check` | Prettier                                                      |

Add `-w <workspace>` to run a script in one workspace, e.g. `npm test -w api`.

## Mock API

All responses are JSON. Errors use one shape: `{ "error": { "code": "NOT_FOUND", "message": "…" } }`.

| Method | Path                           | Description                                                                     |
| ------ | ------------------------------ | ------------------------------------------------------------------------------- |
| GET    | `/api/health`                  | `{ "status": "ok" }`                                                            |
| GET    | `/api/products?limit=N`        | Products plus `total`; 400 `INVALID_LIMIT` for a bad `limit`                    |
| GET    | `/api/products/:handle`        | One product, or 404                                                             |
| GET    | `/api/collections`             | Collections (without products)                                                  |
| GET    | `/api/collections/:handle`     | One collection with its products, or 404                                        |
| POST   | `/api/carts`                   | Create a cart, optionally with `{ lines: [{ merchandiseId, quantity }] }` (201) |
| GET    | `/api/carts/:id`               | One cart, or 404 `CART_NOT_FOUND`                                               |
| POST   | `/api/carts/:id/lines`         | Add lines; adding a variant already in the cart increases its quantity          |
| PATCH  | `/api/carts/:id/lines`         | `{ lines: [{ id, quantity }] }`; quantity `0` removes the line                  |
| DELETE | `/api/carts/:id/lines/:lineId` | Remove a line                                                                   |

Cart requests are all-or-nothing: if any line is invalid (`OUT_OF_STOCK`, `UNKNOWN_MERCHANDISE`,
`INVALID_QUANTITY`, `QUANTITY_LIMIT` above 99 per item), nothing changes.

```bash
curl -s localhost:4000/api/products/classic-tee | head -c 300
curl -s -X POST localhost:4000/api/carts -H 'Content-Type: application/json' \
  -d '{"lines":[{"merchandiseId":"variant-1-1","quantity":2}]}'
```

The catalogue has 8 products and 2 collections. The data deliberately includes sold-out sizes, a fully
sold-out product, sale prices and a size surcharge, so every UI state can be seen. Images are placeholders
from [picsum.photos](https://picsum.photos).

## Project structure

```
.
├── apps/
│   ├── api/                      Express mock API
│   │   ├── src/
│   │   │   ├── app.ts            App setup: middleware, routes, error handling
│   │   │   ├── index.ts          Starts the server
│   │   │   ├── data/             Typed fixtures and a helper that builds products
│   │   │   ├── lib/              Cart store (cart rules), error helper
│   │   │   └── routes/           products, collections, carts
│   │   └── test/                 Vitest + supertest
│   └── storefront/               Hydrogen app (Shopify's skeleton template, adapted)
│       ├── app/
│       │   ├── components/
│       │   │   ├── layout/       Header, Footer, PageLayout, Aside (drawers)
│       │   │   ├── product/      ProductCard, ProductGallery, ProductOptions, Price, Badge
│       │   │   ├── cart/         CartMain, CartLineItem, CartSummary, AddToCartButton
│       │   │   ├── search/       Template search (mock.shop)
│       │   │   └── common/       RouteError, PaginatedResourceSection
│       │   ├── lib/              api.server.ts, cart(.server).ts, navigation, product-options
│       │   ├── routes/           File-based routes (React Router 7)
│       │   └── root.tsx          Layout, root loader (navigation, cart)
│       ├── test/                 Jest + Enzyme
│       └── server.ts             Worker entry; saves the session cookie
├── packages/types/               Shared TypeScript types
├── docs/screenshots/             Images used in this README
├── PLAN.md                       Project plan and milestones
└── CLAUDE.md                     Conventions for contributors (and Claude Code)
```

## Testing

```bash
npm test                 # everything
npm test -w api          # API only (Vitest)
npm test -w storefront   # storefront only (Jest + Enzyme)
```

- **API**: endpoint tests run the Express app in memory with supertest. Each cart test gets a fresh cart store.
- **Storefront**: unit tests for the API client (with a fake `fetch`), cart logic, variant selection and
  navigation, plus Enzyme tests of the product and error components.
- Enzyme has no official React 18 support; the tests use the community adapter
  `@cfaester/enzyme-adapter-react-18`, and `cheerio` is pinned to `1.0.0-rc.12` for Enzyme 3.11.

## Known limitations

- Carts are in memory and are lost when the API restarts (including automatic reloads in `npm run dev`).
- No checkout, taxes or shipping. The checkout button is disabled.
- Search, blogs, policies, account and the footer still use mock.shop rather than the mock API.
- The cart components (drawer, line items, add-to-cart button) have no rendering tests yet; the logic
  under them is tested.
- Scripts need a POSIX shell, so Windows `cmd` isn't supported (WSL works).

Next step in [PLAN.md](PLAN.md): replace `app/lib/api.server.ts` with the real Shopify Storefront API and
deploy to Oxygen.
