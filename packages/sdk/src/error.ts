import type { AW3ErrorCode } from './types/client.js';

/**
 * Typed error thrown by AW3Client for all non-2xx responses and network failures.
 *
 * @example
 * ```ts
 * try {
 *   await client.deploy('svc-id');
 * } catch (err) {
 *   if (err instanceof AW3Error && err.code === 'NOT_FOUND') {
 *     console.error('Service not found');
 *   }
 * }
 * ```
 */
export class AW3Error extends Error {
  readonly code: AW3ErrorCode;
  readonly statusCode?: number;
  readonly details?: unknown;

  constructor(message: string, code: AW3ErrorCode, statusCode?: number, details?: unknown) {
    super(message);
    this.name = 'AW3Error';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }

  static fromStatus(status: number, message: string, details?: unknown): AW3Error {
    let code: AW3ErrorCode;
    if (status === 401) code = 'UNAUTHORIZED';
    else if (status === 403) code = 'FORBIDDEN';
    else if (status === 404) code = 'NOT_FOUND';
    else if (status === 409) code = 'CONFLICT';
    else if (status === 422 || status === 400) code = 'VALIDATION_ERROR';
    else if (status === 429) code = 'RATE_LIMITED';
    else code = 'SERVER_ERROR';
    return new AW3Error(message, code, status, details);
  }
}
