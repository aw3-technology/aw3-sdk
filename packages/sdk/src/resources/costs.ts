import type { CostBreakdown, CostBreakdownDimension, CostSummary } from '../types/cost.js';

type RequestFn = <T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string | number | boolean | undefined>,
) => Promise<T>;

export class CostResource {
  constructor(private readonly req: RequestFn) {}

  /**
   * Get the org's cost summary, broken down by provider and category. Amounts are
   * converted to USD.
   *
   * @param options.from - ISO date: only records whose period starts on/after this.
   * @param options.to   - ISO date: only records whose period starts on/before this.
   */
  async getSummary(options?: { from?: string; to?: string }): Promise<CostSummary> {
    const raw = await this.req<{
      total?: number;
      totalAmount?: number;
      currency?: string;
      byProvider?: Record<string, number>;
      byCategory?: Record<string, number>;
      truncated?: boolean;
      warning?: string;
      currencyWarning?: string;
    }>('GET', '/costs/summary', undefined, {
      // The route's query params are `since` / `until`.
      since: options?.from,
      until: options?.to,
    });
    return {
      ...raw,
      totalAmount: raw?.totalAmount ?? raw?.total ?? 0,
      currency: raw?.currency ?? 'USD',
      periodStart: options?.from,
      periodEnd: options?.to,
      byProvider: raw?.byProvider ?? {},
      byCategory: (raw?.byCategory ?? {}) as CostSummary['byCategory'],
    };
  }

  /**
   * Get a cost breakdown grouped by one dimension.
   *
   * @param groupBy - provider | category | service | project | environment (default provider)
   */
  async getBreakdown(options?: {
    groupBy?: CostBreakdownDimension;
    from?: string;
    to?: string;
  }): Promise<CostBreakdown> {
    const dimension = options?.groupBy ?? 'provider';
    // The API names ID dimensions after the CostRecord columns.
    const apiDim = ({ service: 'serviceId', project: 'projectId', environment: 'environmentId' } as Record<string, string>)[dimension] ?? dimension;
    const raw = await this.req<{
      breakdown?: Array<Record<string, unknown> & { amount: number; currency?: string }>;
      grandTotal?: number;
      currency?: string;
    }>('GET', '/costs/breakdown', undefined, {
      groupBy: apiDim,
      since: options?.from,
      until: options?.to,
    });
    const total = raw?.grandTotal ?? 0;
    const rows = (raw?.breakdown ?? []).map((b) => ({
      dimension,
      value: String(b[apiDim] ?? 'unknown'),
      amount: b.amount,
      currency: b.currency ?? raw?.currency ?? 'USD',
      pct: total > 0 ? (b.amount / total) * 100 : 0,
    }));
    return { rows, total, periodStart: options?.from, periodEnd: options?.to };
  }
}
