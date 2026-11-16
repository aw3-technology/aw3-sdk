import type { CreateSecretOptions, Secret } from '../types/secret.js';
import type { PaginatedResult } from '../types/common.js';

type RequestFn = <T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string | number | boolean | undefined>,
) => Promise<T>;

export class SecretResource {
  constructor(private readonly req: RequestFn) {}

  /** List secret keys for an environment. Values are never returned. */
  async list(environmentId: string): Promise<PaginatedResult<Secret>> {
    return this.req<PaginatedResult<Secret>>('GET', '/secrets', undefined, { environmentId });
  }

  /** Create or update a secret. */
  async create(environmentId: string, options: CreateSecretOptions): Promise<Secret> {
    return this.req<Secret>('POST', '/secrets', { environmentId, ...options });
  }

  /** Delete a secret by ID. */
  async delete(id: string): Promise<void> {
    return this.req<void>('DELETE', `/secrets/${id}`);
  }
}
