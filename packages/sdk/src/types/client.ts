export interface AW3ClientOptions {
  baseUrl: string;
  token: string;
  /** Request timeout in milliseconds, default 30000 */
  timeoutMs?: number;
  /** Max retries on 5xx and network errors for GET/HEAD/PUT/DELETE (POST/PATCH are never retried), default 3 */
  maxRetries?: number;
  /**
   * Fetch implementation used for API requests, default the global `fetch`.
   * The AW3 API passes an in-process one when it runs the hosted MCP endpoint.
   */
  fetch?: typeof fetch;
}

export type AW3ErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'TIMEOUT';
