import type { ToolHandler, Args, HandlerMap, RequiredArgsMap } from './types.js';

// ── Providers ─────────────────────────────────────────────────────────────

export const handlers: HandlerMap = {

  list_providers: ({ sdk }, a) =>
    sdk.providers.list({ limit: a.limit as number }),

  get_provider_health: ({ sdk }) =>
    sdk.providers.getBulkHealth(),

  check_provider_health: ({ sdk }, a) =>
    sdk.providers.checkHealth(a.providerId as string),

  // ── Database Platform ─────────────────────────────────────────────────────

  list_databases: ({ api }) =>
    api.get('/databases'),

  create_database: ({ api }, a) =>
    api.post('/databases', {
      name: a.name,
      engine: a.engine,
      version: a.version,
      size: a.size,
      region: a.region,
      highAvailability: a.highAvailability,
    }),

  get_database: ({ api }, a) =>
    api.get(`/databases/${a.databaseId}`),

  delete_database: ({ api }, a) =>
    api.delete(`/databases/${a.databaseId}`),

  create_database_snapshot: ({ api }, a) =>
    api.post(`/databases/${a.databaseId}/snapshots`, { label: a.label }),

  list_database_snapshots: ({ api }, a) =>
    api.get(`/databases/${a.databaseId}/snapshots`),

  get_database_metrics: ({ api }, a) =>
    api.get(`/databases/${a.databaseId}/metrics`),

  // ── Terraform ─────────────────────────────────────────────────────────────

  export_terraform: ({ api }, a) =>
    api.post('/terraform/export', { projectId: a.projectId, environmentId: a.environmentId }),

  // ── Network & CDN ─────────────────────────────────────────────────────────

  get_network_topology: ({ api }) =>
    api.get('/network-topology/graph'),

  list_cdn_distributions: ({ api }) =>
    api.get('/cdn/distributions'),

  purge_cdn_cache: ({ api }, a) =>
    api.post(`/cdn/distributions/${a.distributionId}/purge`, { paths: a.paths }),

  // ── Service Catalog & Scorecards ──────────────────────────────────────────

  get_service_catalog: ({ api }) =>
    api.get('/service-catalog'),

  update_service_catalog_entry: ({ api }, a) =>
    api.put(`/service-catalog/${a.serviceId}`, {
      owner: a.owner,
      tier: a.tier,
      tags: a.tags,
      description: a.description,
    }),

  get_service_scorecard: ({ api }, a) =>
    api.get(`/services/${a.serviceId}/scorecard`),

  get_platform_scorecards: ({ api }) =>
    api.get('/platform-engineering/scorecards'),
};

export const requiredArgs: RequiredArgsMap = {
  // Providers
  check_provider_health: ['providerId'],
  // Database Platform
  create_database: ['name', 'engine'],
  get_database: ['databaseId'],
  delete_database: ['databaseId'],
  create_database_snapshot: ['databaseId'],
  list_database_snapshots: ['databaseId'],
  get_database_metrics: ['databaseId'],
  // Service Catalog
  update_service_catalog_entry: ['serviceId'],
  get_service_scorecard: ['serviceId'],
  // CDN
  purge_cdn_cache: ['distributionId'],
};
