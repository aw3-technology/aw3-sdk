import type { DeployResult } from './deployment.js';

export interface TrafficWeight {
  targetId: string;
  weight: number;
  /** Provider account backing the target. */
  providerAccountId?: string;
  /** Provider slug, when known. */
  provider?: string;
  region?: string;
  isActive?: boolean;
}

/** GET /traffic/status/:serviceId, normalized. */
export interface TrafficStatus {
  serviceId: string;
  totalWeight?: number;
  weights: TrafficWeight[];
  /** Raw active targets with their latest deployment and health check. */
  targets?: Array<Record<string, unknown>>;
}

/** PUT /traffic/weights/:serviceId */
export interface TrafficWeightsResult {
  serviceId: string;
  weights: Record<string, number>;
}

export interface BlueGreenOptions {
  serviceId: string;
  greenTargetId: string;
  commitSha?: string;
  commitMessage?: string;
}

export interface BlueGreenDeployResult {
  type: 'blue-green';
  greenTargetId: string;
  blueTargetIds: string[];
  deployment: DeployResult;
  note?: string;
}

export interface BlueGreenPromoteResult {
  serviceId: string;
  promoted: string;
  weights: Record<string, number>;
}

export interface CanaryOptions {
  serviceId: string;
  canaryTargetId: string;
  stableTargetId: string;
  commitSha?: string;
  commitMessage?: string;
  /** Initial canary traffic percentage, 1–50, default 5 */
  initialWeight?: number;
}

export interface CanaryDeployResult {
  type: 'canary';
  canaryTargetId: string;
  stableTargetId: string;
  currentWeight: number;
  deployment: DeployResult;
  note?: string;
}

/** The canary/stable pair that advance and rollback operate on. */
export interface CanaryTargets {
  canaryTargetId: string;
  stableTargetId: string;
}

export interface CanaryAdvanceResult {
  serviceId: string;
  canaryTargetId: string;
  previousWeight: number;
  currentWeight: number;
  fullyRamped: boolean;
  [key: string]: unknown;
}

export interface CanaryRollbackResult {
  serviceId: string;
  status: string;
  stableTargetId: string;
}
