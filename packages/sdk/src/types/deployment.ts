/** Deployment statuses as stored by the API (lowercase). */
export type DeploymentStatus =
  | 'pending'
  | 'building'
  | 'deploying'
  | 'active'
  | 'failed'
  | 'cancelled'
  | 'rollback';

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

/** Per-target outcome inside a deploy response. */
export interface DeployTargetOutcome {
  targetId: string;
  /** Provider account ID backing the target. */
  provider: string;
  weight: number;
  status: 'fulfilled' | 'rejected';
  /** Present when status is 'fulfilled'. */
  result?: { deploymentId: string; targetId: string; result?: unknown };
  /** Present when status is 'rejected'. */
  error?: string;
  region?: string;
}

/**
 * Response of POST /deployments (and rollback). A deploy fans out to every active
 * provider target, so one call can create several Deployment records; use
 * `getDeploymentIds()` to collect them.
 */
export interface DeployResult {
  serviceId: string;
  totalTargets: number;
  succeeded: number;
  failed: number;
  failedTargets: Array<{ targetId: string; providerAccountId: string; region: string; error: string }>;
  details: DeployTargetOutcome[];
  /** Rollback only: the deployment whose commit was re-deployed. */
  rolledBackTo?: string;
}

/** Response of POST /deployments/intent. */
export interface DeployIntentResult {
  intent: string;
  action: string;
  reasoning?: string;
  /** true when called with confirm=false: nothing was deployed. */
  dryRun?: boolean;
  preview?: { wouldDeploy: string[]; wouldRollbackTo: string | null };
  message?: string;
  /** Present once executed (confirm=true). */
  result?: unknown;
}

export interface DeployOptions {
  commitSha?: string;
  commitMessage?: string;
  strategy?: DeploymentStrategy;
  canaryPercent?: number;
  /** Branch to build when no `commitSha` is given (default: the project's default branch). */
  branch?: string;
  /** Deploy to only this one of the service's provider targets (default: every active target). */
  targetId?: string;
  testCoveragePercent?: number;
  highestVulnerabilitySeverity?: 'critical' | 'high' | 'medium' | 'low' | 'none';
  /** Approved ApprovalRequest ID — required for production environments. */
  approvalId?: string;
  /** Duplicate requests with the same key return the first result. */
  idempotencyKey?: string;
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
