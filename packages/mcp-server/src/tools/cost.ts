import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const costTools: Tool[] = [
  {
    name: 'get_cost_summary',
    description: 'Get the org cost summary (USD) broken down by provider and category. Unbounded unless from/to are given.',
    inputSchema: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'ISO 8601 start date.' },
        to: { type: 'string', description: 'ISO 8601 end date.' },
      },
      required: [],
    },
  },
  {
    name: 'get_cost_breakdown',
    description: 'Get detailed cost breakdown grouped by a specific dimension.',
    inputSchema: {
      type: 'object',
      properties: {
        groupBy: { type: 'string', enum: ['provider', 'category', 'service', 'project', 'environment'], description: 'Dimension to group by.' },
        from: { type: 'string', description: 'ISO 8601 start date.' },
        to: { type: 'string', description: 'ISO 8601 end date.' },
      },
      required: [],
    },
  },
  {
    name: 'list_budgets',
    description: 'List all budgets with current spend, limits, and alert thresholds.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Filter by project (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'create_budget',
    description: 'Create a new cost budget with alert thresholds.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Budget name.' },
        amount: { type: 'number', description: 'Monthly budget amount in USD.' },
        projectId: { type: 'string', description: 'Scope to a project (optional).' },
        serviceId: { type: 'string', description: 'Scope to a service (optional).' },
        alertThresholds: {
          type: 'array',
          items: { type: 'number' },
          description: 'Alert at these % thresholds (e.g. [50, 80, 100]).',
        },
      },
      required: ['name', 'amount'],
    },
  },
  {
    name: 'get_cost_forecast',
    description: 'Get projected costs for the current billing period based on spend trends.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Scope forecast to a project (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'get_arbitrage_recommendations',
    description:
      'Get multi-cloud cost arbitrage recommendations: identifies cheaper providers for your workloads with egress-aware savings.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_finops_maturity',
    description:
      'Get FinOps maturity score across 5 dimensions: visibility, budgeting, optimization, governance, automation.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_egress_analysis',
    description: 'Get unapplied egress cost recommendations (cross-provider transfer costs with potential savings), largest savings first.',
    inputSchema: {
      type: 'object',
      properties: {
        minSavings: { type: 'number', description: 'Only include recommendations saving more than this many USD/month (default 5).' },
      },
      required: [],
    },
  },
];

export const costOptimizerTools: Tool[] = [
  {
    name: 'get_cost_optimization_opportunities',
    description: 'Get identified cost optimization opportunities: right-sizing, unused resources, reserved instance recommendations.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'run_cost_optimizer',
    description: 'Trigger a fresh cost optimization analysis scan.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_cost_optimizer_savings',
    description: 'Get estimated and realized savings from applied cost optimizations.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_cost_tags',
    description: 'List all cost allocation tags and their usage across resources.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_untagged_resources',
    description: 'Get resources that are missing cost allocation tags (helps identify unattributed spend).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_spot_fleet_recommendations',
    description: 'Get spot/preemptible instance recommendations with interruption rates and savings estimates.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_spot_fleet_savings',
    description: 'Get aggregate monthly savings from spot/preemptible instance usage.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

export const revenueTools: Tool[] = [
  {
    name: 'get_revenue_dashboard',
    description: 'Get the revenue intelligence dashboard: infrastructure cost vs revenue correlation, unit economics.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_service_roi',
    description: 'Get ROI analysis for a service: infrastructure cost vs attributed revenue.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
      },
      required: ['serviceId'],
    },
  },
];
