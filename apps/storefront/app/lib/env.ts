/**
 * Build-time environment flags, in one place.
 *
 * Kept in its own module because `import.meta.env` only exists in Vite builds:
 * Jest can't parse it, so the test config swaps this file for `test/stubs/env.ts`.
 */

/** `true` in `shopify hydrogen dev`, `false` in production builds. */
export const isDev: boolean = import.meta.env.DEV;
