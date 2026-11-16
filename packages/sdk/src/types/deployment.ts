export type DeploymentStatus =
  | 'PENDING'
  | 'BUILDING'
  | 'DEPLOYING'
  | 'RUNNING'
  | 'FAILED'
  | 'CANCELLED'
  | 'ROLLED_BACK';

export type DeploymentStrategy = 'standard' | 'blue-green' | 'canary';

export interface Deployment {
  id: string;
  serviceId: string;
  providerTargetId?: string;
  status: DeploymentStatus;
  strategy?: DeploymentStrategy;
  canaryPercent?: number;
  commitSha?: string;
  commitMessage?: string;
  deployUrl?: string;
  buildLog?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  error?: string;
}

export interface DeployResult {
  deployment: Deployment;
  message?: string;
}

export interface DeployOptions {
  commitSha?: string;
  commitMessage?: string;
  strategy?: DeploymentStrategy;
  canaryPercent?: number;
  targetId?: string;
  branch?: string;
  testCoveragePercent?: number;
  highestVulnerabilitySeverity?: 'critical' | 'high' | 'medium' | 'low' | 'none';
}

export type RecommendationStatus = 'pending' | 'applied' | 'dismissed';
export type RecommendationImpact = 'low' | 'medium' | 'high' | 'critical';

export interface Recommendation {
  id: string;
  projectId: string;
  type: 'cost' | 'performance' | 'reliability' | 'security';
  title: string;
  description: string;
  impact: RecommendationImpact;
  confidence: number;
  estimatedSavings?: number;
  estimatedLatencyGain?: number;
  actionPayload?: Record<string, unknown>;
  status: RecommendationStatus;
  appliedAt?: string;
  dismissedAt?: string;
  createdAt: string;
}
