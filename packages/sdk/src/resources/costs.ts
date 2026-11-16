import type { CostBreakdown, CostSummary } from '../types/cost.js';

type RequestFn = <T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string | number | boolean | undefined>,
) => Promise<T>;

export class CostResource {
  constructor(private readonly req: RequestFn) {}

  /**
   * Get cost summary for an org, broken down by provider and category.
   *
   * @param options.from - ISO date string for period start (default: 30 days ago).
   * @param options.to   - ISO date string for period end (default: now).
   */
  async getSummary(options?: {
    from?: string;
    to?: string;
    serviceId?: string;
  }): Promise<CostSummary> {
    return this.req<CostSummary>('GET', '/costs/summary', undefined, {
      from: options?.from,
      to: options?.to,
      serviceId: options?.serviceId,
    });
  }

  /**
   * Get detailed cost breakdown grouped by a dimension.
   *
   * @param groupBy - One of: provider, category, service, region
   */
  async getBreakdown(options?: {
    groupBy?: 'provider' | 'category' | 'service' | 'region';
    from?: string;
    to?: string;
  }): Promise<CostBreakdown> {
    return this.req<CostBreakdown>('GET', '/costs/breakdown', undefined, {
      groupBy: options?.groupBy,
      from: options?.from,
      to: options?.to,
    });
  }
}
