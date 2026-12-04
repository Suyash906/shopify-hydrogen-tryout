/// <reference types="vite/client" />
/// <reference types="react-router" />
/// <reference types="@shopify/oxygen-workers-types" />
/// <reference types="@shopify/hydrogen/react-router-types" />

// Enhance TypeScript's built-in typings.
import '@total-typescript/ts-reset';

declare global {
  /**
   * Extra environment variables used by this storefront, on top of Hydrogen's
   * built-in ones. Locally they are read from `.env` (see `.env.example`).
   */
  interface Env {
    /** Base URL of the Node mock API, e.g. `http://localhost:4000`. */
    MOCK_API_URL: string;
  }
}
