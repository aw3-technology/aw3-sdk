import type { BlueGreenOptions, CanaryOptions, TrafficStatus } from '../types/traffic.js';
import type { DeployResult } from '../types/deployment.js';

type RequestFn = <T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string | number | boolean | undefined>,
) => Promise<T>;

export class TrafficResource {
  constructor(private readonly req: RequestFn) {}

  /** Get current traffic weights and routing status for a service. */
  async getStatus(serviceId: string): Promise<TrafficStatus> {
    return this.req<TrafficStatus>('GET', `/traffic/status/${serviceId}`);
  }

  /**
   * Set percentage traffic weights across provider targets.
   * Weights must sum to 100.
   */
  async setWeights(serviceId: string, weights: Record<string, number>): Promise<TrafficStatus> {
    return this.req<TrafficStatus>('PUT', `/traffic/weights/${serviceId}`, { weights });
  }

  /**
   * Start a blue/green deployment: deploy the new (green) target while keeping
   * the current (blue) target serving 100% of traffic.
   */
  async startBlueGreen(options: BlueGreenOptions): Promise<DeployResult> {
    return this.req<DeployResult>('POST', '/traffic/blue-green', options);
  }

  /** Promote the green target to receive 100% of traffic, retiring blue. */
  async promoteBlueGreen(serviceId: string): Promise<TrafficStatus> {
    return this.req<TrafficStatus>('POST', `/traffic/blue-green/promote/${serviceId}`);
  }

  /**
   * Start a canary deployment. Traffic begins routing `initialWeight` percent
   * to the canary target.
   */
  async startCanary(options: CanaryOptions): Promise<DeployResult> {
    return this.req<DeployResult>('POST', '/traffic/canary', options);
  }

  /** Advance the canary to the next ramp step: [1, 5, 10, 25, 50, 100]%. */
  async advanceCanary(serviceId: string): Promise<TrafficStatus> {
    return this.req<TrafficStatus>('POST', `/traffic/canary/${serviceId}/advance`);
  }

  /** Roll back a canary: set canary weight to 0% and stable to 100%. */
  async rollbackCanary(serviceId: string): Promise<TrafficStatus> {
    return this.req<TrafficStatus>('POST', `/traffic/canary/${serviceId}/rollback`);
  }

  /**
   * Configure geo-routing rules: send requests from specific regions/continents
   * to designated provider targets.
   */
  async setGeoRouting(
    serviceId: string,
    rules: Array<{ region: string; targetId: string; geoPrefix: string }>,
  ): Promise<{ updated: boolean }> {
    return this.req<{ updated: boolean }>('PUT', `/traffic/geo/${serviceId}`, { rules });
  }
}
