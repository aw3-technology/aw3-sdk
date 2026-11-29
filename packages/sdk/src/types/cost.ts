export type CostCategory =
  | 'compute'
  | 'bandwidth'
  | 'storage'
  | 'requests'
  | 'dns'
  | 'ssl'
  | 'support'
  | 'other';

export interface CostRecord {
  id: string;
  orgId: string;
  providerAccountId: string;
  serviceId?: string;
  provider: string;
  category: CostCategory;
  amount: number;
  currency: string;
  periodStart: string;
  periodEnd: string;
  createdAt: string;
}

export interface CostSummary {
  /** Total in USD. */
  totalAmount: number;
  currency: string;
  /** Echo of the requested `from`; undefined when unbounded. */
  periodStart?: string;
  /** Echo of the requested `to`; undefined when unbounded. */
  periodEnd?: string;
  /** True when the API capped the records it aggregated. */
  truncated?: boolean;
  warning?: string;
  byProvider: Record<string, number>;
  byCategory: Partial<Record<CostCategory, number>> & Record<string, number>;
}

export interface CostBreakdown {
  rows: Array<{
    dimension: string;
    value: string;
    amount: number;
    currency: string;
    pct: number;
  }>;
  periodStart?: string;
  periodEnd?: string;
  total: number;
}

export type CostBreakdownDimension = 'provider' | 'category' | 'service' | 'project' | 'environment';
