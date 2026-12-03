import { AW3Client } from '@aw3/sdk';
import { resolveConfig } from './config.js';
import type { AW3Config } from './config.js';

/**
 * Build an AW3Client from resolved config + optional CLI flag overrides.
 */
export function buildClient(overrides: Partial<AW3Config> = {}): AW3Client {
  const config = resolveConfig(overrides);
  return new AW3Client({ baseUrl: config.baseUrl, token: config.token });
}

/**
 * Make a raw HTTP request to the AW3 API without the typed SDK.
 * Used by CLI commands that target endpoints not yet in the SDK.
 */
export async function rawRequest<T>(
  method: string,
  path: string,
  overrides: Partial<AW3Config> = {},
  body?: unknown,
  query?: Record<string, string | number | boolean | undefined>,
): Promise<T> {
  const config = resolveConfig(overrides);
  let url = `${config.baseUrl.replace(/\/$/, '')}${path}`;

  if (query) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined) params.set(k, String(v));
    }
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const res = await fetch(url, {
    method,
    // Only declare a JSON body when there is one — Fastify rejects an empty body sent as application/json.
    headers: body !== undefined
      ? { 'Content-Type': 'application/json', Authorization: `Bearer ${config.token}` }
      : { Authorization: `Bearer ${config.token}` },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let msg = `HTTP ${res.status}: ${res.statusText}`;
    try {
      const d = await res.json() as { message?: string; error?: string };
      msg = d.message ?? d.error ?? msg;
    } catch { /* ignore */ }
    throw new Error(msg);
  }

  // Some DELETE endpoints return 204 with no body
  if (res.status === 204) return undefined as unknown as T;

  return res.json() as Promise<T>;
}
