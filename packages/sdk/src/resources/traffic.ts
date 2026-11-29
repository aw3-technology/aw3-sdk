import type {
  BlueGreenDeployResult,
  BlueGreenOptions,
  BlueGreenPromoteResult,
  CanaryAdvanceResult,
  CanaryDeployResult,
  CanaryOptions,
  CanaryRollbackResult,
  CanaryTargets,
  TrafficStatus,
  TrafficWeightsResult,
} from '../types/traffic.js';

type RequestFn = <T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string | number | boolean | undefined>,
) => Promise<T>;

export class TrafficResource {
  constructor(private readonly req: RequestFn) {}

  /** Get current traffic weights for a service's active provider targets. */
  async getStatus(serviceId: string): Promise<TrafficStatus> {
    const raw = await this.req<{
      serviceId: string;
      totalWeight?: number;
      targets?: Array<{ id: string; weight: number; providerAccountId?: string; region?: string; isActive?: boolean } & Record<string, unknown>>;
    }>('GET', `/traffic/status/${serviceId}`);
    const targets = raw?.targets ?? [];
    return {
      serviceId: raw?.serviceId ?? serviceId,
      totalWeight: raw?.totalWeight,
      weights: targets.map((t) => ({
        targetId: t.id,
        weight: t.weight,
        providerAccountId: t.providerAccountId,
        region: t.region,
        isActive: t.isActive,
      })),
      targets,
    };
  }

  /**
   * Set percentage traffic weights across provider targets (admin role).
   * Keys are provider target IDs; weights must sum to 100.
   */
  async setWeights(serviceId: string, weights: Record<string, number>): Promise<TrafficWeightsResult> {
    return this.req<TrafficWeightsResult>('PUT', `/traffic/weights/${serviceId}`, { weights });
  }

  /**
   * Start a blue/green deployment: deploy to the green target while the current
   * (blue) targets keep their traffic.
   */
  async startBlueGreen(options: BlueGreenOptions): Promise<BlueGreenDeployResult> {
    return this.req<BlueGreenDeployResult>('POST', '/traffic/blue-green', options);
  }

  /** Shift 100% of traffic to the green target. */
  async promoteBlueGreen(serviceId: string, greenTargetId: string): Promise<BlueGreenPromoteResult> {
    return this.req<BlueGreenPromoteResult>('POST', `/traffic/blue-green/promote/${serviceId}`, { greenTargetId });
  }

  /**
   * Start a canary deployment. Traffic begins routing `initialWeight` percent
   * (1–50) to the canary target.
   */
  async startCanary(options: CanaryOptions): Promise<CanaryDeployResult> {
    return this.req<CanaryDeployResult>('POST', '/traffic/canary', options);
  }

  /** Advance the canary to the next ramp step: [1, 5, 10, 25, 50, 100]%. */
  async advanceCanary(serviceId: string, targets: CanaryTargets): Promise<CanaryAdvanceResult> {
    return this.req<CanaryAdvanceResult>('POST', `/traffic/canary/${serviceId}/advance`, targets);
  }

  /** Roll back a canary: set canary weight to 0% and stable to 100%. */
  async rollbackCanary(serviceId: string, targets: CanaryTargets): Promise<CanaryRollbackResult> {
    return this.req<CanaryRollbackResult>('POST', `/traffic/canary/${serviceId}/rollback`, targets);
  }

  /**
   * Configure geo-routing rules: send requests from specific regions/continents
   * to designated provider targets. The service needs at least one domain.
   */
  async setGeoRouting(
    serviceId: string,
    rules: Array<{ region: string; targetId: string; geoPrefix: string }>,
  ): Promise<{ serviceId: string; routingMode: string; rules: unknown[]; updatedDomains: number }> {
    return this.req('PUT', `/traffic/geo/${serviceId}`, { rules });
  }
}
