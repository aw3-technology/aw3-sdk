import type { AW3ClientOptions, AW3ErrorCode } from './types/client.js';
import { AW3Error } from './error.js';
import { sleep, createTimeoutSignal } from './utils.js';
import { DeploymentResource } from './resources/deployments.js';
import { ServiceResource } from './resources/services.js';
import { TrafficResource } from './resources/traffic.js';
import { ProviderResource } from './resources/providers.js';
import { SecretResource } from './resources/secrets.js';
import { CostResource } from './resources/costs.js';
import { FalcyonResource } from './resources/falcyon.js';

/**
 * Official TypeScript client for the AW3 multi-cloud deployment control plane.
 *
 * Resources are accessed through namespaced sub-clients:
 *   client.deployments  — deployments, rollbacks, logs, recommendations
 *   client.services     — orgs, projects, environments, services, domains, health
 *   client.traffic      — weights, blue/green, canary, geo-routing
 *   client.providers    — cloud provider accounts
 *   client.secrets      — encrypted secrets
 *   client.costs        — cost summary and breakdown
 *   client.falcyon      — Falcyon source-code security scores
 *
 * @example
 * ```ts
 * import { AW3Client } from '@aw3/sdk';
 *
 * const client = new AW3Client({ baseUrl: 'https://app.aw3.host/api', token: process.env.AW3_TOKEN! });
 * const result = await client.deployments.deploy('svc-123', { commitSha: 'abc1234' });
 * ```
 */
export class AW3Client {
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly fetchImpl: typeof fetch;

  readonly deployments: DeploymentResource;
  readonly services: ServiceResource;
  readonly traffic: TrafficResource;
  readonly providers: ProviderResource;
  readonly secrets: SecretResource;
  readonly costs: CostResource;
  readonly falcyon: FalcyonResource;

  constructor(options: AW3ClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.token = options.token;
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.maxRetries = options.maxRetries ?? 3;
    this.fetchImpl = options.fetch ?? ((input, init) => fetch(input, init));

    const req = this.request.bind(this);
    this.deployments = new DeploymentResource(req, { baseUrl: this.baseUrl, token: this.token });
    this.services    = new ServiceResource(req);
    this.traffic     = new TrafficResource(req);
    this.providers   = new ProviderResource(req);
    this.secrets     = new SecretResource(req);
    this.costs       = new CostResource(req);
    this.falcyon     = new FalcyonResource(req);
  }

  // ── Internal request helper ──────────────────────────────────────────────────

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    query?: Record<string, string | number | boolean | undefined>,
  ): Promise<T> {
    let url = `${this.baseUrl}${path}`;

    if (query) {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) params.set(key, String(value));
      }
      const qs = params.toString();
      if (qs) url += `?${qs}`;
    }

    let lastErr: unknown;
    // Only retry idempotent methods: a retried POST /deployments after a 5xx or a
    // dropped connection can start a second deployment.
    const idempotent = method === 'GET' || method === 'HEAD' || method === 'PUT' || method === 'DELETE';
    const attempts = idempotent ? this.maxRetries + 1 : 1;

    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        const res = await this.fetchImpl(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.token}`,
          },
          body: body !== undefined ? JSON.stringify(body) : undefined,
          signal: createTimeoutSignal(this.timeoutMs),
        });

        if (!res.ok) {
          let errorMessage = `HTTP ${res.status}: ${res.statusText}`;
          let details: unknown;
          try {
            details = await res.json();
            const d = details as { message?: string; error?: string };
            errorMessage = d.message ?? d.error ?? errorMessage;
          } catch {
            // ignore JSON parse errors
          }
          // Don't retry client errors
          if (res.status < 500) {
            throw AW3Error.fromStatus(res.status, errorMessage, details);
          }
          lastErr = AW3Error.fromStatus(res.status, errorMessage, details);
          if (attempt < attempts - 1) {
            await sleep(Math.min(1000 * 2 ** attempt, 8000));
            continue;
          }
          throw lastErr;
        }

        // DELETE (and some POST) routes answer 204 No Content.
        if (res.status === 204 || res.headers.get('content-length') === '0') {
          return undefined as T;
        }
        try {
          return await res.json() as T;
        } catch {
          throw new AW3Error(
            `Server returned non-JSON response (status ${res.status})`,
            'SERVER_ERROR',
            res.status,
          );
        }
      } catch (err) {
        if (err instanceof AW3Error) throw err;
        const msg = (err as Error).message ?? 'Network error';
        const code: AW3ErrorCode = msg.includes('timeout') || msg.includes('AbortError')
          ? 'TIMEOUT'
          : 'NETWORK_ERROR';
        lastErr = new AW3Error(msg, code);
        if (attempt < attempts - 1) {
          await sleep(Math.min(1000 * 2 ** attempt, 8000));
          continue;
        }
        throw lastErr;
      }
    }

    throw lastErr;
  }
}
