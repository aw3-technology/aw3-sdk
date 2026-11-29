import type { CreateProviderOptions, ProviderAccount } from '../types/provider.js';
import type { PaginatedResult } from '../types/common.js';
import { toPage } from '../utils.js';

type RequestFn = <T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string | number | boolean | undefined>,
) => Promise<T>;

export class ProviderResource {
  constructor(private readonly req: RequestFn) {}

  /** List cloud provider accounts configured for the org (GET /providers is unpaginated). */
  async list(options?: { cursor?: string; limit?: number }): Promise<PaginatedResult<ProviderAccount>> {
    const page = toPage<ProviderAccount>(await this.req<unknown>('GET', '/providers'));
    return options?.limit ? { ...page, data: page.data.slice(0, options.limit) } : page;
  }

  /** Fetch a single provider account. */
  async get(id: string): Promise<ProviderAccount> {
    return this.req<ProviderAccount>('GET', `/providers/${id}`);
  }

  /**
   * Register a new cloud provider account.
   * Credentials are encrypted at rest via AES-256-GCM.
   */
  async create(options: CreateProviderOptions): Promise<ProviderAccount> {
    return this.req<ProviderAccount>('POST', '/providers', options);
  }

  /** Deactivate and remove a provider account. */
  async delete(id: string): Promise<void> {
    await this.req<void>('DELETE', `/providers/${id}`);
  }

  /** Trigger an on-demand credential health check for a provider (admin role). */
  async checkHealth(id: string): Promise<{
    status: string;
    healthy: boolean;
    message?: string;
    latencyMs?: number | null;
    checkedAt?: string;
  }> {
    const raw = await this.req<{ status: string; healthy: boolean; details?: string; latencyMs?: number | null; checkedAt?: string }>(
      'POST', `/providers/${id}/health-check`,
    );
    return { ...raw, message: raw?.details };
  }

  /** Get stored health status for all registered providers (no live checks). */
  async getBulkHealth(): Promise<Array<{
    providerId: string;
    provider: string;
    displayName?: string;
    status: string;
    checkedAt?: string | null;
    healthWarning?: string | null;
  }>> {
    const raw = await this.req<{ data?: Array<{ id: string; provider: string; displayName?: string; status: string; lastVerifiedAt?: string | null; healthWarning?: string | null }> }>(
      'GET', '/providers/health',
    );
    return (raw?.data ?? []).map((a) => ({
      providerId: a.id,
      provider: a.provider,
      displayName: a.displayName,
      status: a.status,
      checkedAt: a.lastVerifiedAt ?? null,
      healthWarning: a.healthWarning ?? null,
    }));
  }
}
