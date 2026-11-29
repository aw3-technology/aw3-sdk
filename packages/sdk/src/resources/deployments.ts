import type { Deployment, DeployOptions, DeployResult, DeployIntentResult, Recommendation } from '../types/deployment.js';
import type { LogEntry, PaginatedResult } from '../types/common.js';
import { streamDeploymentLogs } from '../streaming.js';
import { toPage, unwrapData } from '../utils.js';

type RequestFn = <T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string | number | boolean | undefined>,
) => Promise<T>;

export class DeploymentResource {
  constructor(
    private readonly req: RequestFn,
    private readonly streamCtx: { baseUrl: string; token: string },
  ) {}

  /** Trigger a new deployment for a service. */
  async deploy(serviceId: string, options?: DeployOptions): Promise<DeployResult> {
    return this.req<DeployResult>('POST', '/deployments', { serviceId, ...options });
  }

  /**
   * Roll back a deployment. Optionally specify a target deployment ID to roll
   * back to; otherwise rolls back to the most recent successful deployment.
   */
  async rollback(deploymentId: string, targetDeploymentId?: string, approvalId?: string): Promise<DeployResult> {
    return this.req<DeployResult>(
      'POST',
      `/deployments/${deploymentId}/rollback`,
      { ...(targetDeploymentId ? { targetDeploymentId } : {}), ...(approvalId ? { approvalId } : {}) },
    );
  }

  /** Fetch a single deployment by ID. */
  async get(id: string): Promise<Deployment> {
    return unwrapData<Deployment>(await this.req<unknown>('GET', `/deployments/${id}`));
  }

  /** List deployments with optional filtering and cursor pagination. */
  async list(options?: {
    serviceId?: string;
    cursor?: string;
    limit?: number;
  }): Promise<PaginatedResult<Deployment>> {
    const raw = await this.req<unknown>('GET', '/deployments', undefined, {
      serviceId: options?.serviceId,
      cursor: options?.cursor,
      limit: options?.limit,
    });
    return toPage<Deployment>(raw);
  }

  /** Fetch the stored build log for a deployment. */
  async getLogs(deploymentId: string): Promise<{ logs: string; status: string }> {
    return this.req<{ logs: string; status: string }>('GET', `/deployments/${deploymentId}/logs`);
  }

  /**
   * Stream live deployment logs using the SSE endpoint.
   * Falls back to polling if the runtime doesn't support EventSource.
   */
  async streamLogs(
    deploymentId: string,
    onLog: (entry: LogEntry) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    return streamDeploymentLogs(
      this.streamCtx.baseUrl,
      this.streamCtx.token,
      deploymentId,
      (id) => this.getLogs(id),
      onLog,
      signal,
    );
  }

  /**
   * Compare a service environment's secret keys with an incoming set of keys.
   * Values are never returned — only key presence is compared.
   */
  async getDiff(
    serviceId: string,
    incomingKeys: string[],
  ): Promise<{ added: string[]; removed: string[]; unchanged: string[]; summary?: string }> {
    const raw = await this.req<{ secretsDiff?: { added: string[]; removed: string[]; unchanged: string[]; summary?: string } }>(
      'GET', '/deployments/diff', undefined, {
        serviceId,
        incoming: JSON.stringify(Object.fromEntries(incomingKeys.map((k) => [k, '']))),
      },
    );
    return raw.secretsDiff ?? { added: [], removed: [], unchanged: [] };
  }

  /**
   * Deploy using a natural language intent string.
   * AW3 uses Claude to resolve the intent to a provider/region/strategy.
   *
   * The API only executes when `confirm` is true; by default it returns a dry-run
   * plan (`dryRun: true`, `preview`) so the caller can show it before deploying.
   */
  async deployWithIntent(serviceId: string, intent: string, options?: { confirm?: boolean }): Promise<DeployIntentResult> {
    return this.req<DeployIntentResult>('POST', '/deployments/intent', {
      serviceId,
      intent,
      confirm: options?.confirm ?? false,
    });
  }

  /** List active recommendations for a project. */
  async listRecommendations(projectId?: string): Promise<PaginatedResult<Recommendation>> {
    const raw = await this.req<unknown>('GET', '/recommendations', undefined, { projectId });
    return toPage<Recommendation>(raw);
  }

  /** Generate fresh AI recommendations for a project. */
  async generateRecommendations(projectId: string): Promise<Recommendation[]> {
    const raw = await this.req<Recommendation[] | { data: Recommendation[] }>('POST', '/recommendations/generate', { projectId });
    return Array.isArray(raw) ? raw : raw?.data ?? [];
  }

  /** Apply a recommendation's suggested action. */
  async applyRecommendation(id: string): Promise<Recommendation> {
    return this.req<Recommendation>('POST', `/recommendations/${id}/apply`);
  }

  /** Dismiss a recommendation. */
  async dismissRecommendation(id: string): Promise<Recommendation> {
    return this.req<Recommendation>('POST', `/recommendations/${id}/dismiss`);
  }
}
