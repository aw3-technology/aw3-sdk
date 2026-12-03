import type { ToolHandler, Args, HandlerMap, RequiredArgsMap } from './types.js';

// ── Costs & Billing ───────────────────────────────────────────────────────

export const handlers: HandlerMap = {

  get_cost_summary: ({ sdk }, a) =>
    sdk.costs.getSummary({
      from: a.from as string,
      to: a.to as string,
    }),

  get_cost_breakdown: ({ sdk }, a) =>
    sdk.costs.getBreakdown({
      groupBy: a.groupBy as 'provider' | 'category' | 'service' | 'project' | 'environment',
      from: a.from as string,
      to: a.to as string,
    }),

  list_budgets: ({ api }, a) =>
    api.get('/budgets', { projectId: a.projectId }),

  create_budget: ({ api }, a) =>
    api.post('/budgets', {
      name: a.name,
      amount: a.amount,
      projectId: a.projectId,
      serviceId: a.serviceId,
      alertThresholds: a.alertThresholds,
    }),

  get_cost_forecast: ({ api }, a) =>
    api.get('/costs/forecast', { projectId: a.projectId }),

  get_arbitrage_recommendations: ({ api }) =>
    api.get('/arbitrage/opportunities'),

  get_finops_maturity: ({ api }) =>
    api.get('/finops/maturity'),

  get_egress_analysis: ({ api }, a) =>
    api.get('/egress/recommendations', { minSavings: a.minSavings }),

  // ── Cost Optimizer & Tags ─────────────────────────────────────────────────

  get_cost_optimization_opportunities: ({ api }) =>
    api.get('/cost-optimizer/opportunities'),

  run_cost_optimizer: ({ api }) =>
    api.post('/cost-optimizer/run'),

  get_cost_optimizer_savings: ({ api }) =>
    api.get('/cost-optimizer/savings'),

  list_cost_tags: ({ api }) =>
    api.get('/cost-tags'),

  get_untagged_resources: ({ api }) =>
    api.get('/cost-tags/untagged'),

  get_spot_fleet_recommendations: ({ api }) =>
    api.get('/spot-fleet/recommendations'),

  get_spot_fleet_savings: ({ api }) =>
    api.get('/spot-fleet/savings'),

  // ── Revenue Intelligence ──────────────────────────────────────────────────

  get_revenue_dashboard: ({ api }) =>
    api.get('/revenue-intelligence/dashboard'),

  get_service_roi: ({ api }, a) =>
    api.get(`/revenue-intelligence/roi/${a.serviceId}`),
};

export const requiredArgs: RequiredArgsMap = {
  // Costs
  create_budget: ['name', 'amount'],
  // Revenue
  get_service_roi: ['serviceId'],
};
