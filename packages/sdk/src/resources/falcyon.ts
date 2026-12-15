import type { FalcyonSbomCheck, FalcyonScanOptions, FalcyonScanResult, FalcyonServiceScore } from '../types/falcyon.js';
import { unwrapData } from '../utils.js';

type RequestFn = <T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string | number | boolean | undefined>,
) => Promise<T>;

/** Falcyon (falcyon.com) source-code security checks for services and SBOMs. */
export class FalcyonResource {
  constructor(private readonly req: RequestFn) {}

  /** The latest public Falcyon score of a service's repository. Read-only: never starts a scan. */
  async getServiceScore(serviceId: string): Promise<FalcyonServiceScore> {
    return unwrapData<FalcyonServiceScore>(
      await this.req<unknown>('GET', `/compliance/falcyon/services/${encodeURIComponent(serviceId)}`),
    );
  }

  /**
   * Scan a service's repository now (member role) and wait up to ~20 s for the result.
   * `status: 'unavailable'` with `code: 'still_running'` means the scan continues: retry later.
   */
  async scanService(serviceId: string, options: FalcyonScanOptions = {}): Promise<FalcyonScanResult> {
    const body = options.commitSha ? { commitSha: options.commitSha } : {};
    return unwrapData<FalcyonScanResult>(
      await this.req<unknown>('POST', `/compliance/falcyon/services/${encodeURIComponent(serviceId)}/scan`, body),
    );
  }

  /** Falcyon's saved scores for the npm and PyPI packages in a deployment's SBOM. */
  async checkSbom(deploymentId: string): Promise<FalcyonSbomCheck> {
    return unwrapData<FalcyonSbomCheck>(
      await this.req<unknown>('GET', `/compliance/falcyon/sbom/${encodeURIComponent(deploymentId)}`),
    );
  }
}
