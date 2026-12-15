/** Falcyon (falcyon.com) source-code security checks. */

export type FalcyonVerdict = 'clear' | 'review' | 'risky' | 'dangerous';
export type FalcyonSeverity = 'critical' | 'high' | 'medium' | 'low';

/** GET /compliance/falcyon/services/:serviceId — the latest public score; never starts a scan. */
export type FalcyonServiceScore =
  | {
      serviceId: string;
      repoUrl: string | null;
      status: 'scanned';
      /** 0–100. 85+ clear, 65+ review, 40+ risky, below 40 dangerous. */
      score: number;
      verdict: FalcyonVerdict;
      scannedAt: string;
      reportUrl: string;
    }
  | {
      serviceId: string;
      repoUrl: string | null;
      status: 'not_scanned';
      /** Falcyon page that scans the repository. */
      scanUrl: string;
    }
  | {
      serviceId: string;
      repoUrl: string | null;
      status: 'unavailable';
      reason: string;
    };

export interface FalcyonFindingSummary {
  severity: FalcyonSeverity;
  title: string;
  count: number;
}

/** Why a scan has no result. `still_running` means: retry later. */
export type FalcyonUnavailableCode =
  | 'skipped'
  | 'not_configured'
  | 'no_repo'
  | 'unsupported_repo'
  | 'not_found'
  | 'rate_limited'
  | 'still_running'
  | 'failed'
  | 'error';

/** POST /compliance/falcyon/services/:serviceId/scan */
export type FalcyonScanResult =
  | {
      serviceId: string;
      /** The commit asked for (or the latest deployed commit); null scans the default branch. */
      commitSha: string | null;
      status: 'done';
      scanId: string;
      score: number;
      verdict: FalcyonVerdict;
      highestSeverity: FalcyonSeverity | 'none';
      /** Up to five of the most severe findings. */
      topFindings: FalcyonFindingSummary[];
      reportUrl: string;
      /** The commit Falcyon actually scanned. */
      commit: string | null;
      /** True when the requested commit couldn't be scanned and the default branch was used. */
      defaultBranchOnly: boolean;
    }
  | {
      serviceId: string;
      commitSha: string | null;
      status: 'unavailable';
      code: FalcyonUnavailableCode;
      reason: string;
      reportUrl?: string;
    };

export interface FalcyonScanOptions {
  /** 7–40 character hex commit id. Defaults to the latest deployed commit, else the default branch. */
  commitSha?: string;
}

export interface FalcyonPackageVerdict {
  ecosystem: 'npm' | 'pypi';
  name: string;
  version: string;
  scanned: boolean;
  score?: number;
  verdict?: FalcyonVerdict;
  reportUrl?: string;
  /** Set when the package has not been scanned yet. */
  scanUrl?: string;
}

/** GET /compliance/falcyon/sbom/:deploymentId */
export interface FalcyonSbomCheck {
  deploymentId: string;
  /** Packages Falcyon rates risky or dangerous. */
  flagged: number;
  results: FalcyonPackageVerdict[];
  /** Packages from other ecosystems (only npm and PyPI are checked). */
  skipped: number;
  /** True when the SBOM had more packages than are looked up per request. */
  truncated: boolean;
}

/**
 * The `falcyon-score` policy constraint: blocks deploys whose repository commit
 * Falcyon scores below `minScore`. Pass it in a policy's `constraints`.
 */
export interface FalcyonScoreConstraint {
  type: 'falcyon-score';
  /** 0–100, default 40. */
  minScore?: number;
  /** Also block on a finding at least this severe. Default 'never'. */
  failOn?: FalcyonSeverity | 'never';
  /** What to do when Falcyon has no score. Default 'block'. */
  onUnavailable?: 'block' | 'allow';
}
