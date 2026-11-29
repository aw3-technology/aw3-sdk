import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const trafficTools: Tool[] = [
  {
    name: 'get_traffic_status',
    description: 'Get current traffic routing status for a service: weights per target, canary state, health.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
      },
      required: ['serviceId'],
    },
  },
  {
    name: 'advance_canary',
    description: 'Advance a canary deployment to the next traffic ramp step (1% → 5% → 10% → 25% → 50% → 100%).',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID with active canary.' },
        canaryTargetId: { type: 'string', description: 'Provider target ID receiving canary traffic.' },
        stableTargetId: { type: 'string', description: 'Provider target ID serving stable traffic.' },
      },
      required: ['serviceId', 'canaryTargetId', 'stableTargetId'],
    },
  },
  {
    name: 'rollback_canary',
    description: 'Immediately abort a canary rollout: set canary to 0% and stable to 100%.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        canaryTargetId: { type: 'string', description: 'Provider target ID receiving canary traffic.' },
        stableTargetId: { type: 'string', description: 'Provider target ID serving stable traffic.' },
      },
      required: ['serviceId', 'canaryTargetId', 'stableTargetId'],
    },
  },
  {
    name: 'set_traffic_weights',
    description: 'Manually set traffic percentage weights across provider targets. Weights must sum to 100.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        weights: {
          type: 'object',
          description: 'Map of target ID → percentage (e.g. {"tgt-abc": 80, "tgt-xyz": 20}).',
          additionalProperties: { type: 'number' },
        },
      },
      required: ['serviceId', 'weights'],
    },
  },
];

export const domainTools: Tool[] = [
  {
    name: 'list_domains',
    description: 'List all custom domains with SSL status and DNS verification state.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'add_domain',
    description: 'Add a custom domain and associate it with a service.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: { type: 'string', description: 'Domain name (e.g. "app.example.com").' },
        serviceId: { type: 'string', description: 'Service ID to route traffic to.' },
      },
      required: ['domain', 'serviceId'],
    },
  },
  {
    name: 'remove_domain',
    description: 'Remove a custom domain.',
    inputSchema: {
      type: 'object',
      properties: {
        domainId: { type: 'string', description: 'Domain ID to remove.' },
      },
      required: ['domainId'],
    },
  },
];

export const multiRegionTools: Tool[] = [
  {
    name: 'list_multi_region_deployments',
    description: 'List multi-region deployments with per-region status.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'trigger_multi_region_deploy',
    description: 'Deploy a service to multiple regions simultaneously.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        regions: { type: 'array', items: { type: 'string' }, description: 'Target regions (e.g. ["us-east-1", "eu-west-1"]).' },
        strategy: { type: 'string', enum: ['all-at-once', 'rolling', 'canary-per-region'], description: 'Multi-region strategy.' },
      },
      required: ['serviceId', 'regions'],
    },
  },
  {
    name: 'get_multi_region_regions',
    description: 'List available regions across all providers with latency and cost data.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'export_terraform',
    description: 'Export current infrastructure state as Terraform HCL code for version control and reproducibility.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID to export (optional, defaults to all).' },
        environmentId: { type: 'string', description: 'Environment ID to export (optional).' },
      },
      required: [],
    },
  },
];

export const networkTools: Tool[] = [
  {
    name: 'get_network_topology',
    description: 'Get the network topology graph showing service-to-service connections, latencies, and traffic flow.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_cdn_distributions',
    description: 'List CDN distributions with status, origin, and cache hit rate.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'purge_cdn_cache',
    description: 'Purge CDN cache for a distribution (full or specific paths).',
    inputSchema: {
      type: 'object',
      properties: {
        distributionId: { type: 'string', description: 'CDN distribution ID.' },
        paths: { type: 'array', items: { type: 'string' }, description: 'Specific paths to purge (optional, purges all if omitted).' },
      },
      required: ['distributionId'],
    },
  },
];
