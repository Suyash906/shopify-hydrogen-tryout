# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

A Shopify Hydrogen storefront (React + TypeScript) that reads product data from a
Node.js + Express mock API. See [PLAN.md](PLAN.md) for the full plan and milestones.
Status: milestones 1–7 and the cart (9) are done. Home, `/products`, `/products/:handle`,
`/collections*`, the header navigation and the cart read from the mock API; search, blogs,
policies, account and footer still use the template's mock.shop data.

Notes:

- `apps/storefront` is Shopify's Hydrogen skeleton template. It keeps its own ESLint config
  and Prettier config (`@shopify/prettier-config`); the root ESLint config ignores it.
- The storefront's Shopify CLI scripts (`dev`, `build`, `preview`, `codegen`) start with
  `INIT_CWD="$PWD"`. The CLI resolves the project from `INIT_CWD`, which npm sets to the
  folder you ran npm from (the repo root for `-w storefront`). Without it the CLI says
  "outside of a Hydrogen project". The prefix is POSIX-shell syntax (macOS/Linux/WSL).
- Storefront tests use Enzyme with the community React 18 adapter
  (`@cfaester/enzyme-adapter-react-18`). Keep `cheerio` pinned to `1.0.0-rc.12`: newer
  cheerio breaks Enzyme 3.11. Import `describe`/`it`/`expect` from `@jest/globals`.
- Use `isDev` from `~/lib/env` instead of `import.meta.env.DEV`: Jest can't parse
  `import.meta`, so `jest.config.cjs` maps that module to `test/stubs/env.ts`.
- Routes that call the API define their own `ErrorBoundary` with `<RouteError>`. The root
  boundary renders outside `PageLayout` (no header), so it's only a last resort.
- Cart: lives on the mock API (`/api/carts`, in memory, lost on API restart); the storefront
  stores only the cart id in the session (`lib/cart.server.ts`). Every cart change is a form
  POST to `/cart` with an `intent` (`add` | `update` | `remove`; see `lib/cart.ts`). Use
  fetchers for in-page changes; `useOptimisticCart` applies pending ones. Keep
  `MAX_LINE_QUANTITY` in `lib/cart.ts` equal to the API's.
- Images come from picsum.photos. They are allowed by `imgSrc` in the CSP in
  `apps/storefront/app/entry.server.tsx`; add any new image host there.
- Keep root `eslint` and `typescript` on the same major versions as the storefront (ESLint 9,
  TS 5.9). Otherwise npm splits the packages across two node_modules and the storefront lint breaks.

## Layout (npm workspaces)

- `apps/storefront`: Hydrogen app (React Router v7, Vite, Tailwind)
  - Components live in feature folders under `app/components/`: `layout/` (Header, Footer,
    PageLayout, Aside), `product/`, `cart/`, `search/`, `common/` (RouteError,
    PaginatedResourceSection). Put a new component in the folder of the feature it serves.
  - No barrel `index.ts` files: import directly (`~/components/product/ProductCard`). Use the
    `~/components/...` alias across folders, `./X` only within a folder.
  - Tests stay flat in `apps/storefront/test/`.
- `apps/api`: Express + TypeScript mock API on port 4000, serving typed fixtures from `src/data/` (TypeScript, checked against the shared types)
- `packages/types`: shared TS types (`Product`, `Collection`, `Money`, `Image`)

## Commands (once scaffolded)

- `npm install`: install all workspaces
- `npm run dev`: run the API (:4000) and the storefront (:3000) together via `concurrently`;
  `npm run dev:api` / `npm run dev:web` run one. Pass a port with `npm run dev:web -- --port 3100`.
- `npm test`: Vitest in `apps/api`, Jest + Enzyme in `apps/storefront` (`npm test -w <workspace>` for one)
- `npm run typecheck`: `tsc --noEmit` across workspaces
- `npm run lint`: ESLint + Prettier

## Conventions

- TypeScript strict mode everywhere; no `any`. Shared shapes go in `packages/types`.
  Don't duplicate them in either app.
- Mock data mirrors Shopify Storefront API field names (`handle`, `featuredImage`,
  `priceRange.minVariantPrice`, `variants`), so the later switch to real Shopify stays small.
- The storefront only reaches the API through `apps/storefront/app/lib/api.server.ts`, called
  from route `loader`s (server side). Components never fetch directly.
- The API base URL comes from the `MOCK_API_URL` env var. Never hardcode it.
- Each route handles not-found (throw a 404 `Response`) and has an error boundary.
- Keep it simple. This is a learning project, so prefer clarity over abstraction.

## Comments and docstrings

This is a learning project, so the code should explain itself to a reader new to
Hydrogen and Express.

- Every exported function, method, class, React component, route `loader`/`action` and
  Express route handler gets a TSDoc (`/** ... */`) block. Say what it does and why,
  and give each param (`@param`) and the return value (`@returns`). Add `@throws` when
  it throws (for example a 404 `Response`).
- Every interface/type in `packages/types` gets a docstring, and so does each
  non-obvious field.
- Start each file with a short comment on its role (e.g. "Route: product detail page").
- Use inline comments for non-obvious logic and Hydrogen/React Router concepts
  (loaders, server vs. client, `useLoaderData`). Don't restate code that is already clear.

Example:

```ts
/**
 * Fetches a single product by its URL handle from the mock API.
 * Runs on the server inside route loaders. Never call it from a component.
 *
 * @param handle - The product's URL-friendly identifier, e.g. "classic-tee".
 * @returns The product, or `null` if the API responds with 404.
 * @throws Error if the API is unreachable or returns a non-404 error.
 */
export async function getProduct(handle: string): Promise<Product | null> { ... }
```

## Workflow

- Node 22. Use npm, not yarn or pnpm.
- Run `npm run typecheck` and `npm test` before saying work is done.
- Commit only when asked.
