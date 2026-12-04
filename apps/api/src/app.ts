/**
 * Builds the Express application: middleware, routes and error handling.
 *
 * It is kept separate from `index.ts` (which starts the server) so tests can
 * create the app and send requests to it without opening a network port.
 */
import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import type { HealthResponse } from '@hydrogen-tryout/types';
import { productsRouter } from './routes/products';
import { collectionsRouter } from './routes/collections';
import { sendError } from './lib/errors';

/**
 * Creates a fully configured Express app for the mock API.
 *
 * @returns The Express application, ready to `listen()` or test with supertest.
 */
export function createApp(): express.Express {
  const app = express();

  // Allow cross-origin requests. The storefront calls this API from its server-side
  // loaders, so CORS isn't strictly needed, but it lets you open the endpoints
  // from browser dev tools or other local tools.
  app.use(cors());

  /** GET /api/health: liveness check. */
  app.get('/api/health', (_req, res) => {
    const body: HealthResponse = { status: 'ok' };
    res.json(body);
  });

  app.use('/api/products', productsRouter);
  app.use('/api/collections', collectionsRouter);

  // Any request no route matched.
  app.use((req, res) => {
    sendError(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.path} does not exist.`);
  });

  /**
   * Last-resort error handler. Express identifies it as an error handler by its
   * four parameters. It logs the error and hides the details from the client.
   */
  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    sendError(res, 500, 'INTERNAL_ERROR', 'Something went wrong.');
  };
  app.use(errorHandler);

  return app;
}
