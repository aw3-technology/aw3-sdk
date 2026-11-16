export interface TrafficWeight {
  targetId: string;
  weight: number;
  provider: string;
  region: string;
  isActive: boolean;
}

export interface TrafficStatus {
  serviceId: string;
  weights: TrafficWeight[];
  strategy: 'standard' | 'blue-green' | 'canary';
  canaryPercent?: number;
  blueTargetId?: string;
  greenTargetId?: string;
}

export interface BlueGreenOptions {
  serviceId: string;
  greenTargetId: string;
  commitSha?: string;
  commitMessage?: string;
}

export interface CanaryOptions {
  serviceId: string;
  canaryTargetId: string;
  stableTargetId: string;
  commitSha?: string;
  commitMessage?: string;
  /** Initial canary traffic percentage, default 5 */
  initialWeight?: number;
}
