import type { Deployment, DeployOptions, DeployResult, Recommendation } from '../types/deployment.js';
import type { LogEntry, PaginatedResult } from '../types/common.js';
import { streamDeploymentLogs } from '../streaming.js';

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
  async rollback(deploymentId: string, targetDeploymentId?: string): Promise<DeployResult> {
    return this.req<DeployResult>(
      'POST',
      `/deployments/${deploymentId}/rollback`,
      targetDeploymentId ? { targetDeploymentId } : undefined,
    );
  }

  /** Fetch a single deployment by ID. */
  async get(id: string): Promise<Deployment> {
    return this.req<Deployment>('GET', `/deployments/${id}`);
  }

  /** List deployments with optional filtering and cursor pagination. */
  async list(options?: {
    serviceId?: string;
    cursor?: string;
    limit?: number;
  }): Promise<PaginatedResult<Deployment>> {
    return this.req<PaginatedResult<Deployment>>('GET', '/deployments', undefined, {
      serviceId: options?.serviceId,
      cursor: options?.cursor,
      limit: options?.limit,
    });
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
   * Get a diff of secret keys between an environment and an incoming set.
   * Values are never returned — only key presence is compared.
   */
  async getDiff(
    environmentId: string,
    incomingKeys: string[],
  ): Promise<{ added: string[]; removed: string[]; unchanged: string[] }> {
    return this.req('GET', '/deployments/diff', undefined, {
      environmentId,
      keys: incomingKeys.join(','),
    });
  }

  /**
   * Deploy using a natural language intent string.
   * AW3 uses Claude to resolve the intent to a provider/region/strategy.
   */
  async deployWithIntent(serviceId: string, intent: string): Promise<DeployResult> {
    return this.req<DeployResult>('POST', '/deployments/intent', { serviceId, intent });
  }

  /** List active recommendations for a project. */
  async listRecommendations(projectId?: string): Promise<PaginatedResult<Recommendation>> {
    return this.req<PaginatedResult<Recommendation>>('GET', '/recommendations', undefined, { projectId });
  }

  /** Generate fresh AI recommendations for a project. */
  async generateRecommendations(projectId: string): Promise<Recommendation[]> {
    return this.req<Recommendation[]>('POST', '/recommendations/generate', { projectId });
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
