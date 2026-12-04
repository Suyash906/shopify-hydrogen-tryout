/**
 * Helpers for sending errors in the shared `ApiErrorResponse` shape, so every
 * non-2xx response from this API looks the same to the storefront.
 */
import type { Response } from 'express';
import type { ApiErrorResponse } from '@hydrogen-tryout/types';

/**
 * Sends a JSON error response.
 *
 * @param res - The Express response to write to.
 * @param status - HTTP status code, e.g. 404.
 * @param code - Machine-readable error code, e.g. `"NOT_FOUND"`.
 * @param message - Human-readable explanation.
 */
export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
): void {
  const body: ApiErrorResponse = { error: { code, message } };
  res.status(status).json(body);
}
