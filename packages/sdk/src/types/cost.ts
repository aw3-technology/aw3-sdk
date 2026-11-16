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
  totalAmount: number;
  currency: string;
  periodStart: string;
  periodEnd: string;
  byProvider: Record<string, number>;
  byCategory: Record<CostCategory, number>;
}

export interface CostBreakdown {
  rows: Array<{
    dimension: string;
    value: string;
    amount: number;
    currency: string;
    pct: number;
  }>;
  periodStart: string;
  periodEnd: string;
  total: number;
}
