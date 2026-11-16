import type { CreateProviderOptions, ProviderAccount } from '../types/provider.js';
import type { PaginatedResult } from '../types/common.js';

type RequestFn = <T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string | number | boolean | undefined>,
) => Promise<T>;

export class ProviderResource {
  constructor(private readonly req: RequestFn) {}

  /** List cloud provider accounts configured for the org. */
  async list(options?: { cursor?: string; limit?: number }): Promise<PaginatedResult<ProviderAccount>> {
    return this.req<PaginatedResult<ProviderAccount>>('GET', '/providers', undefined, {
      cursor: options?.cursor,
      limit: options?.limit,
    });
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
    return this.req<void>('DELETE', `/providers/${id}`);
  }

  /** Trigger an on-demand credential health check for a provider. */
  async checkHealth(id: string): Promise<{ status: string; message?: string }> {
    return this.req<{ status: string; message?: string }>('POST', `/providers/${id}/health-check`);
  }

  /** Get bulk health status for all registered providers. */
  async getBulkHealth(): Promise<Array<{ providerId: string; status: string; checkedAt: string }>> {
    return this.req<Array<{ providerId: string; status: string; checkedAt: string }>>('GET', '/providers/health');
  }
}
