import type { ToolHandler, Args, HandlerMap, RequiredArgsMap } from './types.js';

// ── Platform & DX ─────────────────────────────────────────────────────────

export const handlers: HandlerMap = {

  // ── Product help (public; same corpus as the in-app assistant) ───────────

  search_help: ({ api }, a) =>
    api.get('/help/search', { q: a.query, limit: a.limit }),

  get_help_topic: ({ api }, a) =>
    api.get('/help/topic', { id: a.id }),

  global_search: ({ api }, a) =>
    api.get('/search', { q: a.query, types: a.types ? (a.types as string[]).join(',') : undefined, limit: a.limit }),

  get_activity_feed: ({ api }, a) =>
    api.get('/activity', { limit: a.limit, type: a.type, serviceId: a.serviceId }),

  get_platform_status: ({ api }) =>
    api.get('/public/platform-status'),

  get_changelog: ({ api }, a) =>
    api.get('/changelog', { limit: a.limit }),

  get_usage_analytics: ({ api }) =>
    api.get('/usage-analytics/overview'),

  // ── Bulk Operations ───────────────────────────────────────────────────────

  bulk_deploy: ({ api }, a) =>
    api.post('/bulk/deploy', { serviceIds: a.serviceIds, branch: a.branch, strategy: a.strategy }),

  bulk_upsert_secrets: ({ api }, a) =>
    api.post('/bulk/secrets/upsert', { environmentId: a.environmentId, secrets: a.secrets }),

  bulk_tag_services: ({ api }, a) =>
    api.post('/bulk/services/tag', { serviceIds: a.serviceIds, tags: a.tags }),

  get_bulk_operations_history: ({ api }, a) =>
    api.get('/bulk/operations/history', { limit: a.limit }),

  // ── Access Requests & Approvals ───────────────────────────────────────────

  list_access_requests: ({ api }, a) =>
    api.get('/access-requests', { status: a.status }),

  create_access_request: ({ api }, a) =>
    api.post('/access-requests', {
      resourceType: a.resourceType,
      resourceId: a.resourceId,
      role: a.role,
      justification: a.justification,
      durationHours: a.durationHours,
    }),

  approve_access_request: ({ api }, a) =>
    api.post(`/access-requests/${a.requestId}/approve`),

  reject_access_request: ({ api }, a) =>
    api.post(`/access-requests/${a.requestId}/reject`, { reason: a.reason }),

  // ── Feature Flags ─────────────────────────────────────────────────────────

  list_feature_flags: ({ api }, a) =>
    api.get('/feature-flags', { environmentId: a.environmentId }),

  get_feature_flag: ({ api }, a) =>
    api.get(`/feature-flags/${a.flagId}`),

  toggle_feature_flag: ({ api }, a) =>
    api.patch(`/feature-flags/${a.flagId}`, { enabled: a.enabled }),

  create_feature_flag: ({ api }, a) =>
    api.post('/feature-flags', {
      key: a.key,
      name: a.name,
      description: a.description,
      environmentId: a.environmentId,
      enabled: a.enabled ?? false,
      rolloutPercentage: a.rolloutPercentage ?? 0,
    }),

  // ── GitOps & Drift ────────────────────────────────────────────────────────

  get_drift_status: ({ api }, a) =>
    api.get('/drift/reports', { limit: a.limit }),

  sync_drift: ({ api }, a) =>
    api.post(`/drift/reports/${a.reportId}/reconcile`),

  list_gitops_connections: ({ api }) =>
    api.get('/gitops/connections'),

  // ── Integrations & Notifications ──────────────────────────────────────────

  // There is no single "all integrations" endpoint: query each integration's status route.
  list_integrations: async ({ api }) => {
    const names = ['slack', 'teams', 'discord', 'pagerduty', 'opsgenie', 'datadog', 'newrelic',
      'gitlab', 'bitbucket', 'azure-devops', 'jenkins', 'issue-tracker'] as const;
    const results = await Promise.allSettled(names.map((n) => api.get(`/integrations/${n}`)));
    return Object.fromEntries(names.map((n, i) => {
      const r = results[i];
      return [n, r.status === 'fulfilled' ? r.value : { error: (r.reason as Error)?.message ?? 'unavailable' }];
    }));
  },

  list_webhooks: ({ api }) =>
    api.get('/outbound-webhooks'),

  // ── Templates & Blueprints ────────────────────────────────────────────────

  list_blueprints: ({ api }) =>
    api.get('/blueprints'),

  get_blueprint: ({ api }, a) =>
    api.get(`/blueprints/${a.blueprintId}`),

  list_templates: ({ api }) =>
    api.get('/templates'),

  // ── Targets & Policies ────────────────────────────────────────────────────

  list_targets: ({ api }) =>
    api.get('/targets'),

  get_target: ({ api }, a) =>
    api.get(`/targets/${a.targetId}`),

  create_target: ({ api }, a) =>
    api.post('/targets', {
      serviceId: a.serviceId,
      providerAccountId: a.providerAccountId,
      region: a.region,
      weight: a.weight,
    }),

  list_policies: ({ api }) =>
    api.get('/policies'),

  create_policy: ({ api }, a) =>
    api.post('/policies', {
      name: a.name,
      type: a.type,
      rules: a.rules,
      scope: a.scope,
    }),

  // ── SLAs & Addons ────────────────────────────────────────────────────────

  get_sla_dashboard: ({ api }) =>
    api.get('/service-slas/dashboard'),

  list_service_slas: ({ api }, a) =>
    api.get('/service-slas', { serviceId: a.serviceId }),

  list_addon_catalog: ({ api }) =>
    api.get('/managed-addons/catalog'),

  list_addon_instances: ({ api }) =>
    api.get('/managed-addons/instances'),

  install_addon: ({ api }, a) =>
    api.post('/managed-addons/instances', {
      slug: a.slug,
      plan: a.plan,
      serviceId: a.serviceId,
      name: a.name,
    }),

  // ── Code Review & Self-Healing ────────────────────────────────────────────

  analyze_code: ({ api }, a) =>
    api.post('/code-review/analyze', { deploymentId: a.deploymentId, focus: a.focus }),

  get_code_review_results: ({ api }, a) =>
    api.get(`/code-review/results/${a.deploymentId}`),

  get_self_healing_config: ({ api }, a) =>
    api.get(`/self-healing/config/${a.serviceId}`),

  get_self_healing_events: ({ api }, a) =>
    api.get(`/self-healing/events/${a.serviceId}`),

  // ── AI Features & Recommendations ─────────────────────────────────────────

  list_recommendations: ({ sdk }, a) =>
    sdk.deployments.listRecommendations(a.projectId as string),

  generate_recommendations: ({ sdk }, a) =>
    sdk.deployments.generateRecommendations(a.projectId as string),

  apply_recommendation: ({ sdk }, a) =>
    sdk.deployments.applyRecommendation(a.recommendationId as string),

  run_root_cause_analysis: ({ api }, a) =>
    api.post(`/rca/analyze/${a.serviceId}`, { deploymentId: a.deploymentId }),

  natural_language_query: ({ api }, a) =>
    api.post('/nl/parse-intent', { intent: a.query, serviceId: a.serviceId }),
};

export const requiredArgs: RequiredArgsMap = {
  // Help
  search_help: ['query'],
  get_help_topic: ['id'],
  // Platform
  global_search: ['query'],
  // Bulk Operations
  bulk_deploy: ['serviceIds'],
  bulk_upsert_secrets: ['environmentId', 'secrets'],
  bulk_tag_services: ['serviceIds', 'tags'],
  // Access Requests
  create_access_request: ['resourceType', 'resourceId', 'justification'],
  approve_access_request: ['requestId'],
  reject_access_request: ['requestId'],
  // Feature Flags
  get_feature_flag: ['flagId'],
  toggle_feature_flag: ['flagId', 'enabled'],
  create_feature_flag: ['key', 'name'],
  // GitOps
  sync_drift: ['reportId'],
  // Integrations
  // Templates
  get_blueprint: ['blueprintId'],
  // Targets & Policies
  get_target: ['targetId'],
  create_target: ['serviceId', 'providerAccountId', 'region'],
  create_policy: ['name', 'type', 'rules'],
  // Addons
  install_addon: ['slug', 'plan'],
  // Code Review & Self-Healing
  analyze_code: ['deploymentId'],
  get_code_review_results: ['deploymentId'],
  get_self_healing_config: ['serviceId'],
  get_self_healing_events: ['serviceId'],
  // AI
  generate_recommendations: ['projectId'],
  apply_recommendation: ['recommendationId'],
  natural_language_query: ['query'],
  run_root_cause_analysis: ['serviceId'],
};
