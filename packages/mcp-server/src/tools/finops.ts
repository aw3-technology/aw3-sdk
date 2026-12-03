/**
 * AI FinOps MCP tools.
 *
 * Exposes the model catalog, bundle planner, spend analytics, savings report,
 * and self-hosting economics to agents. This is the piece the standalone
 * competitors cannot copy easily: an AI infrastructure advisor that an agent
 * can call mid-task, rather than a dashboard a human has to visit.
 */

import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const finopsCatalogTools: Tool[] = [
  {
    name: 'list_ai_models',
    description:
      'List AI models from the live pricing catalog with per-1M-token prices, context windows, and capability flags. Use to compare model prices or find models meeting specific requirements.',
    inputSchema: {
      type: 'object',
      properties: {
        family: { type: 'string', description: 'Filter by model vendor family, e.g. "anthropic", "qwen", "deepseek". Models served via inference.net have slugs prefixed "inferencenet/".' },
        tools: { type: 'boolean', description: 'Only models supporting tool/function calling.' },
        vision: { type: 'boolean', description: 'Only models accepting image input.' },
        openWeight: { type: 'boolean', description: 'Only open-weight models.' },
        search: { type: 'string', description: 'Substring match on model slug or name.' },
        limit: { type: 'number', description: 'Max results (default 50).' },
      },
      required: [],
    },
  },
  {
    name: 'get_ai_catalog_status',
    description:
      'Check AI model catalog freshness — model counts and hours since the last sync. Call before trusting price-based recommendations.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'sync_ai_catalog',
    description:
      'Trigger a model catalog sync from upstream, refreshing prices and capabilities. Admin only. Appends new price versions; never mutates history.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

export const finopsPlannerTools: Tool[] = [
  {
    name: 'plan_ai_bundle',
    description:
      'Recommend an optimal AI model bundle for a set of workloads under budget, quality, latency, and privacy constraints. Returns cheapest / balanced / highest-quality options with projected monthly cost, cost per successful task, and traffic allocation across primary, escalation, and failover models.',
    inputSchema: {
      type: 'object',
      properties: {
        workloads: {
          type: 'array',
          description: 'Workloads to plan for.',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              category: {
                type: 'string',
                enum: ['support', 'coding', 'research', 'extraction', 'browser_agent', 'creative', 'embedding', 'custom'],
              },
              monthlyRequests: { type: 'number', description: 'Monthly tasks (not calls).' },
              averageInputTokens: { type: 'number' },
              averageOutputTokens: { type: 'number' },
              averageCallsPerTask: { type: 'number', description: 'Model calls per user-visible task. Default 1.' },
              cacheHitRate: { type: 'number', description: '0-1 share of input tokens served from cache.' },
              requiresTools: { type: 'boolean' },
              requiresVision: { type: 'boolean' },
              requiresStructuredOutput: { type: 'boolean' },
              requiresOpenWeight: { type: 'boolean' },
              minimumQuality: { type: 'number', description: '0-1 quality floor. Default 0.7.' },
              maximumLatencyMs: { type: 'number' },
              maximumCostPerTask: { type: 'number' },
              dataClassification: {
                type: 'string',
                enum: ['public', 'internal', 'confidential', 'regulated'],
              },
              growthRateMonthly: { type: 'number', description: 'e.g. 0.15 for +15%/month.' },
            },
            required: ['name', 'category', 'monthlyRequests', 'averageInputTokens', 'averageOutputTokens'],
          },
        },
        constraints: {
          type: 'object',
          properties: {
            monthlyBudgetUsd: { type: 'number' },
            allowedProviders: { type: 'array', items: { type: 'string' } },
            blockedProviders: { type: 'array', items: { type: 'string' } },
            requireZeroRetention: { type: 'boolean' },
            maxProviderConcentration: { type: 'number', description: '0-1 cap on any one family’s spend share.' },
            growthMonths: { type: 'number', description: 'Months of growth to project forward.' },
          },
        },
        activeUsers: { type: 'number', description: 'For cost-per-active-user.' },
        tier: {
          type: 'string',
          enum: ['cheapest', 'balanced', 'highest_quality'],
          description: 'Omit to return all three.',
        },
      },
      required: ['workloads'],
    },
  },
  {
    name: 'analyze_self_hosting',
    description:
      'Compare per-token API pricing against renting or owning GPUs. Returns required GPU count, monthly cost for each option, break-even utilization, payback period, and a recommendation. Accounts for utilization, power, cooling, maintenance, and labour — the costs naive comparisons omit.',
    inputSchema: {
      type: 'object',
      properties: {
        monthlyInputTokens: { type: 'number' },
        monthlyOutputTokens: { type: 'number' },
        apiInputPerMillion: { type: 'number', description: 'USD per 1M input tokens on the API being replaced.' },
        apiOutputPerMillion: { type: 'number' },
        averageUtilization: { type: 'number', description: '0-1. The input that decides the answer; 0.15-0.35 is typical.' },
        tokensPerSecondPerGpu: { type: 'number' },
        peakConcurrentRequests: { type: 'number' },
        cloudGpuHourlyUsd: { type: 'number' },
        gpuPurchasePriceUsd: { type: 'number' },
        gpuPowerDrawWatts: { type: 'number' },
        electricityPricePerKwh: { type: 'number' },
        usefulLifeMonths: { type: 'number' },
        monthlyLabourUsd: { type: 'number' },
      },
      required: ['monthlyInputTokens', 'monthlyOutputTokens', 'apiInputPerMillion', 'apiOutputPerMillion'],
    },
  },
];

export const finopsSpendTools: Tool[] = [
  {
    name: 'get_ai_spend',
    description:
      'Observed AI spend for a period: total cost, cost per successful task, success rate, retry rate, cache hit rate, and spend wasted on tasks that never completed.',
    inputSchema: {
      type: 'object',
      properties: { days: { type: 'number', description: 'Lookback window in days (default 30).' } },
      required: [],
    },
  },
  {
    name: 'get_ai_spend_breakdown',
    description: 'Break AI spend down by model, provider, feature, customer, or workload.',
    inputSchema: {
      type: 'object',
      properties: {
        dimension: { type: 'string', enum: ['model', 'provider', 'feature', 'customer', 'workload'] },
        days: { type: 'number' },
      },
      required: ['dimension'],
    },
  },
  {
    name: 'forecast_ai_spend',
    description:
      'Project month-end AI spend from the month-to-date run rate, with budget headroom and the day the budget is projected to be exhausted.',
    inputSchema: {
      type: 'object',
      properties: { budget: { type: 'number', description: 'Monthly budget in USD.' } },
      required: [],
    },
  },
  {
    name: 'get_ai_savings_report',
    description:
      'Generate costed optimization recommendations from real usage: model substitutions, prompt-caching gaps, retry waste, and provider concentration risk. Each carries an estimated saving, quality impact, confidence, and whether it is measured or estimated from priors.',
    inputSchema: {
      type: 'object',
      properties: { days: { type: 'number', description: 'Analysis window (default 30).' } },
      required: [],
    },
  },
  {
    name: 'get_ai_quality_regressions',
    description:
      'Detect models whose success rate, quality score, or p95 latency has regressed against a baseline window. Only reports moves that clear a minimum sample size.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

export const finopsPolicyTools: Tool[] = [
  {
    name: 'list_ai_routing_policies',
    description: 'List routing policies (bundle/*) — the model ladders the gateway routes through.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'upsert_ai_routing_policy',
    description:
      'Create or update a routing policy. Callers then address it as model="bundle/<slug>" on the OpenAI-compatible gateway, and the platform picks, retries, escalates, and fails over within it.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Lowercase, hyphenated, e.g. "balanced" or "support-cheap".' },
        name: { type: 'string' },
        enabled: { type: 'boolean' },
        priority: { type: 'string', enum: ['cost', 'balanced', 'quality', 'latency'] },
        candidates: {
          type: 'array',
          description: 'Ordered ladder. Roles: primary carries traffic, escalation handles hard cases, fallback covers outages.',
          items: {
            type: 'object',
            properties: {
              modelSlug: { type: 'string' },
              role: { type: 'string', enum: ['primary', 'escalation', 'fallback'] },
              weight: { type: 'number' },
            },
            required: ['modelSlug'],
          },
        },
        maxCostPerTaskUsd: { type: 'number' },
        maxRetries: { type: 'number' },
        requireZeroRetention: { type: 'boolean' },
      },
      required: ['slug', 'name', 'candidates'],
    },
  },
];

export const finopsExperimentTools: Tool[] = [
  {
    name: 'list_ai_experiments',
    description: 'List routing experiments with their stage, traffic share, and arm statistics.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_ai_experiment',
    description:
      'Start a staged experiment comparing a treatment model against a control. Begins in shadow mode and only advances on evidence; guardrail breaches trigger automatic rollback.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        controlModelSlug: { type: 'string' },
        treatmentModelSlug: { type: 'string' },
        policySlug: { type: 'string', description: 'Policy to update on full promotion.' },
        workloadId: { type: 'string' },
        minSuccessRate: { type: 'number', description: '0-1 floor; breaching rolls back.' },
        maxQualityDropPct: { type: 'number', description: 'Tolerated quality drop, default 2%.' },
      },
      required: ['name', 'controlModelSlug', 'treatmentModelSlug'],
    },
  },
  {
    name: 'evaluate_ai_experiment',
    description:
      'Evaluate a running experiment now: arm statistics, cost saving per successful task, quality delta, guardrail status, and a promote/hold/rollback decision.',
    inputSchema: {
      type: 'object',
      properties: { experimentId: { type: 'string' } },
      required: ['experimentId'],
    },
  },
];

export const finopsBenchmarkTools: Tool[] = [
  {
    name: 'run_ai_benchmark',
    description:
      'Benchmark models against a deterministically-graded task suite (extraction, classification, instruction-following, reasoning, coding, tool selection) and record the results as measured performance. Use this so plans rest on measurement rather than heuristic priors. Spends real money — maxSpendUsd is required.',
    inputSchema: {
      type: 'object',
      properties: {
        modelSlugs: { type: 'array', items: { type: 'string' }, description: 'Catalog slugs to benchmark.' },
        maxSpendUsd: { type: 'number', description: 'Hard ceiling on spend for the run. Required.' },
        repeats: { type: 'number', description: 'Runs per task (1-5) to smooth sampling noise.' },
        categories: { type: 'array', items: { type: 'string' }, description: 'Limit to these workload categories.' },
        persist: { type: 'boolean', description: 'Write results into the observed-performance matrix. Default true.' },
      },
      required: ['modelSlugs', 'maxSpendUsd'],
    },
  },
  {
    name: 'get_ai_benchmark_suite',
    description: 'List the benchmark tasks and their categories. Every task is graded deterministically.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_ai_judge_calibration',
    description:
      'Check whether model-based judge scores agree with human labels for this org. Judge scores must not drive routing decisions until this reports trustworthy.',
    inputSchema: { type: 'object', properties: { days: { type: 'number' } }, required: [] },
  },
  {
    name: 'set_ai_zero_retention',
    description:
      'Record that this org has a signed zero-data-retention agreement with a provider. Regulated workloads can only be planned against providers recorded here.',
    inputSchema: {
      type: 'object',
      properties: {
        provider: { type: 'string', description: 'Provider name as it appears in the catalog.' },
        confirmed: { type: 'boolean' },
        reference: { type: 'string', description: 'DPA id, contract URL, or ticket reference.' },
      },
      required: ['provider'],
    },
  },
];

export const finopsProviderKeyTools: Tool[] = [
  {
    name: 'list_ai_provider_keys',
    description:
      'Show which credential the AI gateway uses for each upstream (OpenRouter, inference.net, OpenAI, Anthropic): the org\'s own key, AW3\'s platform key, or none. Returns the last four characters and verification status only — never the key.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'set_ai_provider_key',
    description:
      'Save the org\'s own API key for a gateway provider. Admin only. The key is checked with the provider first; a key the provider rejects is not saved. Only pass a key the user explicitly supplied for this purpose.',
    inputSchema: {
      type: 'object',
      properties: {
        provider: { type: 'string', enum: ['openrouter', 'inferencenet', 'openai', 'anthropic'] },
        apiKey: { type: 'string', description: 'The provider API key.' },
        label: { type: 'string', description: 'Optional note, e.g. which project the key belongs to.' },
      },
      required: ['provider', 'apiKey'],
    },
  },
  {
    name: 'verify_ai_provider_key',
    description: 'Re-check the org\'s stored key for a gateway provider (e.g. after rotating it). Admin only.',
    inputSchema: {
      type: 'object',
      properties: { provider: { type: 'string', enum: ['openrouter', 'inferencenet', 'openai', 'anthropic'] } },
      required: ['provider'],
    },
  },
  {
    name: 'delete_ai_provider_key',
    description: 'Remove the org\'s own key for a gateway provider; traffic falls back to AW3\'s platform key if one exists. Admin only.',
    inputSchema: {
      type: 'object',
      properties: { provider: { type: 'string', enum: ['openrouter', 'inferencenet', 'openai', 'anthropic'] } },
      required: ['provider'],
    },
  },
];

export const finopsTools: Tool[] = [
  ...finopsCatalogTools,
  ...finopsPlannerTools,
  ...finopsSpendTools,
  ...finopsPolicyTools,
  ...finopsExperimentTools,
  ...finopsBenchmarkTools,
  ...finopsProviderKeyTools,
];
