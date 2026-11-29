import type { CreateSecretOptions, Secret } from '../types/secret.js';
import type { PaginatedResult } from '../types/common.js';
import { toPage } from '../utils.js';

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
    return toPage<Secret>(await this.req<unknown>('GET', '/secrets', undefined, { environmentId }));
  }

  /**
   * Create a secret. Keys must match /^[A-Z_][A-Z0-9_]*$/. Creating a key that
   * already exists in the environment fails with CONFLICT (409) — use `update`.
   */
  async create(environmentId: string, options: CreateSecretOptions): Promise<Secret> {
    return this.req<Secret>('POST', '/secrets', { environmentId, ...options });
  }

  /** Replace a secret's value (records a rotation). */
  async update(id: string, options: { value: string; description?: string }): Promise<Secret> {
    return this.req<Secret>('PATCH', `/secrets/${id}`, options);
  }

  /** Delete a secret by ID (admin role). */
  async delete(id: string): Promise<void> {
    await this.req<void>('DELETE', `/secrets/${id}`);
  }
}
