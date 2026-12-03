import type { HandlerMap, RequiredArgsMap } from './types.js';

/**
 * AI FinOps handlers — map tool calls onto the /finops API surface.
 */

function qs(params: Record<string, unknown>): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && v !== '',
  );
  if (entries.length === 0) return '';
  return `?${entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&')}`;
}

export const handlers: HandlerMap = {

  // ── Catalog ──────────────────────────────────────────────────────────────

  list_ai_models: ({ api }, a) =>
    api.get(`/finops/catalog${qs({
      family: a.family,
      tools: a.tools,
      vision: a.vision,
      openWeight: a.openWeight,
      search: a.search,
      limit: a.limit ?? 50,
    })}`),

  get_ai_catalog_status: ({ api }) =>
    api.get('/finops/catalog/status'),

  sync_ai_catalog: ({ api }) =>
    api.post('/finops/catalog/sync'),

  // ── Planner ──────────────────────────────────────────────────────────────

  plan_ai_bundle: ({ api }, a) =>
    api.post('/finops/plan', {
      workloads: a.workloads,
      constraints: a.constraints ?? { monthlyBudgetUsd: null },
      activeUsers: a.activeUsers,
      tier: a.tier,
    }),

  analyze_self_hosting: ({ api }, a) =>
    api.post('/finops/self-hosting', {
      monthlyInputTokens: a.monthlyInputTokens,
      monthlyOutputTokens: a.monthlyOutputTokens,
      apiInputPerMillion: a.apiInputPerMillion,
      apiOutputPerMillion: a.apiOutputPerMillion,
      averageUtilization: a.averageUtilization,
      tokensPerSecondPerGpu: a.tokensPerSecondPerGpu,
      peakConcurrentRequests: a.peakConcurrentRequests,
      cloudGpuHourlyUsd: a.cloudGpuHourlyUsd,
      gpuPurchasePriceUsd: a.gpuPurchasePriceUsd,
      gpuPowerDrawWatts: a.gpuPowerDrawWatts,
      electricityPricePerKwh: a.electricityPricePerKwh,
      usefulLifeMonths: a.usefulLifeMonths,
      monthlyLabourUsd: a.monthlyLabourUsd,
    }),

  // ── Spend ────────────────────────────────────────────────────────────────

  get_ai_spend: ({ api }, a) =>
    api.get(`/finops/spend${qs({ days: a.days ?? 30 })}`),

  get_ai_spend_breakdown: ({ api }, a) =>
    api.get(`/finops/spend/breakdown${qs({ dimension: a.dimension, days: a.days ?? 30 })}`),

  forecast_ai_spend: ({ api }, a) =>
    api.get(`/finops/spend/forecast${qs({ budget: a.budget })}`),

  get_ai_savings_report: ({ api }, a) =>
    api.get(`/finops/report${qs({ days: a.days ?? 30 })}`),

  get_ai_quality_regressions: ({ api }) =>
    api.get('/finops/regressions'),

  // ── Policies ─────────────────────────────────────────────────────────────

  list_ai_routing_policies: ({ api }) =>
    api.get('/finops/policies'),

  upsert_ai_routing_policy: ({ api }, a) =>
    api.put(`/finops/policies/${a.slug}`, {
      name: a.name,
      enabled: a.enabled ?? true,
      priority: a.priority ?? 'balanced',
      candidates: a.candidates,
      maxCostPerTaskUsd: a.maxCostPerTaskUsd,
      maxRetries: a.maxRetries ?? 2,
      requireZeroRetention: a.requireZeroRetention ?? false,
    }),

  // ── Experiments ──────────────────────────────────────────────────────────

  list_ai_experiments: ({ api }) =>
    api.get('/finops/experiments'),

  create_ai_experiment: ({ api }, a) =>
    api.post('/finops/experiments', {
      name: a.name,
      controlModelSlug: a.controlModelSlug,
      treatmentModelSlug: a.treatmentModelSlug,
      policySlug: a.policySlug,
      workloadId: a.workloadId,
      minSuccessRate: a.minSuccessRate,
      maxQualityDropPct: a.maxQualityDropPct,
    }),

  evaluate_ai_experiment: ({ api }, a) =>
    api.post(`/finops/experiments/${a.experimentId}/evaluate`),

  // ── Benchmarks & compliance ──────────────────────────────────────────────

  run_ai_benchmark: ({ api }, a) =>
    api.post('/finops/benchmark', {
      modelSlugs: a.modelSlugs,
      maxSpendUsd: a.maxSpendUsd,
      repeats: a.repeats,
      categories: a.categories,
      persist: a.persist ?? true,
    }),

  get_ai_benchmark_suite: ({ api }) =>
    api.get('/finops/benchmark/suite'),

  get_ai_judge_calibration: ({ api }, a) =>
    api.get(`/finops/judge/calibration${qs({ days: a.days ?? 30 })}`),

  set_ai_zero_retention: ({ api }, a) =>
    api.put(`/finops/zero-retention/${encodeURIComponent(String(a.provider))}`, {
      confirmed: a.confirmed ?? true,
      reference: a.reference,
    }),

  list_ai_provider_keys: ({ api }) => api.get('/finops/provider-keys'),

  set_ai_provider_key: ({ api }, a) =>
    api.put(`/finops/provider-keys/${encodeURIComponent(String(a.provider))}`, {
      apiKey: a.apiKey,
      ...(a.label ? { label: a.label } : {}),
    }),

  verify_ai_provider_key: ({ api }, a) =>
    api.post(`/finops/provider-keys/${encodeURIComponent(String(a.provider))}/verify`, {}),

  delete_ai_provider_key: ({ api }, a) =>
    api.delete(`/finops/provider-keys/${encodeURIComponent(String(a.provider))}`),
};

export const requiredArgs: RequiredArgsMap = {
  plan_ai_bundle: ['workloads'],
  analyze_self_hosting: [
    'monthlyInputTokens', 'monthlyOutputTokens', 'apiInputPerMillion', 'apiOutputPerMillion',
  ],
  get_ai_spend_breakdown: ['dimension'],
  upsert_ai_routing_policy: ['slug', 'name', 'candidates'],
  create_ai_experiment: ['name', 'controlModelSlug', 'treatmentModelSlug'],
  evaluate_ai_experiment: ['experimentId'],
  run_ai_benchmark: ['modelSlugs', 'maxSpendUsd'],
  set_ai_zero_retention: ['provider'],
  set_ai_provider_key: ['provider', 'apiKey'],
  verify_ai_provider_key: ['provider'],
  delete_ai_provider_key: ['provider'],
};
