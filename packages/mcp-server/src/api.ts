/**
 * Lightweight HTTP client for direct AW3 API calls.
 * Used by MCP handlers for endpoints not yet covered by the @aw3/sdk.
 */

export class AW3Api {
  constructor(
    private readonly baseUrl: string,
    private readonly token: string,
    /** Defaults to the global fetch; the hosted endpoint passes an in-process one. */
    private readonly fetchImpl: typeof fetch = (input, init) => fetch(input, init),
  ) {}

  async get<T = unknown>(path: string, query?: Record<string, unknown>): Promise<T> {
    return this.request<T>('GET', path, undefined, query);
  }

  async post<T = unknown>(path: string, body?: unknown, query?: Record<string, unknown>): Promise<T> {
    return this.request<T>('POST', path, body, query);
  }

  async put<T = unknown>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PUT', path, body);
  }

  async patch<T = unknown>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PATCH', path, body);
  }

  async delete<T = unknown>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    query?: Record<string, unknown>,
  ): Promise<T> {
    let url = `${this.baseUrl}${path}`;

    if (query) {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null) params.set(key, String(value));
      }
      const qs = params.toString();
      if (qs) url += `?${qs}`;
    }

    const res = await this.fetchImpl(url, {
      method,
      // Only declare a JSON body when there is one — Fastify rejects an empty body sent as application/json.
      headers: body !== undefined
        ? { 'Content-Type': 'application/json', Authorization: `Bearer ${this.token}` }
        : { Authorization: `Bearer ${this.token}` },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30_000),
    });

    if (!res.ok) {
      let errorMessage = `HTTP ${res.status}: ${res.statusText}`;
      try {
        const details = await res.json() as { message?: string; error?: string };
        errorMessage = details.message ?? details.error ?? errorMessage;
      } catch {
        // ignore
      }
      throw new Error(errorMessage);
    }

    // Handle 204 No Content
    if (res.status === 204) return undefined as T;

    return res.json() as Promise<T>;
  }
}
