/**
 * Jest replacement for `app/lib/env.ts`, which uses `import.meta.env` (Vite-only
 * syntax that Jest can't parse). Mapped in `jest.config.cjs`.
 */

/** Tests behave like development builds, so developer-only details render. */
export const isDev = true;
