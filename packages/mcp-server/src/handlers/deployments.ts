import type { ToolHandler, Args, HandlerMap, RequiredArgsMap } from './types.js';

// ── Deployments ───────────────────────────────────────────────────────────

export const handlers: HandlerMap = {

  list_deployments: ({ sdk }, a) =>
    sdk.deployments.list({ serviceId: a.serviceId as string, limit: a.limit as number }),

  get_deployment: ({ sdk }, a) =>
    sdk.deployments.get(a.deploymentId as string),

  deploy_service: ({ sdk }, a) => {
    const { serviceId, ...opts } = a as {
      serviceId: string;
      commitSha?: string;
      commitMessage?: string;
      branch?: string;
      targetId?: string;
      strategy?: 'standard' | 'blue-green' | 'canary';
      canaryPercent?: number;
    };
    return sdk.deployments.deploy(serviceId, opts);
  },

  rollback_deployment: ({ sdk }, a) =>
    sdk.deployments.rollback(a.deploymentId as string, a.targetDeploymentId as string | undefined),

  get_deployment_logs: ({ sdk }, a) =>
    sdk.deployments.getLogs(a.deploymentId as string),

  get_deployment_diff: ({ api }, a) =>
    api.get('/deployments/compare', { deploymentIdA: a.deploymentIdA, deploymentIdB: a.deploymentIdB }),

  list_scheduled_deployments: ({ api }, a) =>
    api.get('/scheduled-deployments', { serviceId: a.serviceId }),

  create_scheduled_deployment: ({ api }, a) =>
    api.post('/scheduled-deployments', {
      serviceId: a.serviceId,
      scheduledAt: a.scheduledAt,
      commitSha: a.commitSha,
      branch: a.branch,
      strategy: a.strategy,
    }),

  cancel_scheduled_deployment: ({ api }, a) =>
    api.delete(`/scheduled-deployments/${a.scheduledDeploymentId}`),

  // ── Traffic ───────────────────────────────────────────────────────────────

  get_traffic_status: ({ sdk }, a) =>
    sdk.traffic.getStatus(a.serviceId as string),

  advance_canary: ({ sdk }, a) =>
    sdk.traffic.advanceCanary(a.serviceId as string, {
      canaryTargetId: a.canaryTargetId as string,
      stableTargetId: a.stableTargetId as string,
    }),

  rollback_canary: ({ sdk }, a) =>
    sdk.traffic.rollbackCanary(a.serviceId as string, {
      canaryTargetId: a.canaryTargetId as string,
      stableTargetId: a.stableTargetId as string,
    }),

  set_traffic_weights: ({ sdk }, a) =>
    sdk.traffic.setWeights(a.serviceId as string, a.weights as Record<string, number>),

  // ── Canary Analysis ───────────────────────────────────────────────────────

  start_canary_analysis: ({ api }, a) =>
    api.post('/canary-analysis', {
      deploymentId: a.deploymentId,
      baselineDeploymentId: a.baselineDeploymentId,
      metrics: a.metrics,
    }),

  get_canary_analysis: ({ api }, a) =>
    api.get(`/canary-analysis/${a.analysisId}`),

  // ── Deploy Hooks ──────────────────────────────────────────────────────────

  list_deploy_hooks: ({ api }, a) =>
    api.get('/deploy-hooks', { serviceId: a.serviceId }),

  create_deploy_hook: ({ api }, a) =>
    api.post('/deploy-hooks', {
      serviceId: a.serviceId,
      name: a.name,
      type: a.type,
      action: a.action,
      config: a.config,
    }),

  test_deploy_hook: ({ api }, a) =>
    api.post(`/deploy-hooks/${a.hookId}/test`),

  // ── Promotions ────────────────────────────────────────────────────────────

  list_promotions: ({ api }, a) =>
    api.get('/promotions', { serviceId: a.serviceId }),

  create_promotion: ({ api }, a) =>
    api.post('/promotions', {
      serviceId: a.serviceId,
      sourceEnvironmentId: a.sourceEnvironmentId,
      targetEnvironmentId: a.targetEnvironmentId,
    }),

  approve_promotion: ({ api }, a) =>
    api.post(`/promotions/${a.promotionId}/approve`),

  list_promotion_rules: ({ api }) =>
    api.get('/promotion-rules'),

  // ── Multi-Region ──────────────────────────────────────────────────────────

  list_multi_region_deployments: ({ api }) =>
    api.get('/multi-region/deployments'),

  trigger_multi_region_deploy: ({ api }, a) =>
    api.post('/multi-region/deploy', {
      serviceId: a.serviceId,
      regions: a.regions,
      strategy: a.strategy,
    }),

  get_multi_region_regions: ({ api }) =>
    api.get('/multi-region/regions'),
};

export const requiredArgs: RequiredArgsMap = {
  // Deployments
  get_deployment: ['deploymentId'],
  deploy_service: ['serviceId'],
  rollback_deployment: ['deploymentId'],
  get_deployment_logs: ['deploymentId'],
  get_deployment_diff: ['deploymentIdA', 'deploymentIdB'],
  create_scheduled_deployment: ['serviceId', 'scheduledAt'],
  cancel_scheduled_deployment: ['scheduledDeploymentId'],
  // Traffic
  get_traffic_status: ['serviceId'],
  advance_canary: ['serviceId', 'canaryTargetId', 'stableTargetId'],
  rollback_canary: ['serviceId', 'canaryTargetId', 'stableTargetId'],
  set_traffic_weights: ['serviceId', 'weights'],
  // Canary Analysis
  start_canary_analysis: ['deploymentId'],
  get_canary_analysis: ['analysisId'],
  // Deploy Hooks
  create_deploy_hook: ['serviceId', 'name', 'type', 'action'],
  test_deploy_hook: ['hookId'],
  // Promotions
  create_promotion: ['serviceId', 'sourceEnvironmentId', 'targetEnvironmentId'],
  approve_promotion: ['promotionId'],
  // Multi-Region
  trigger_multi_region_deploy: ['serviceId', 'regions'],
};
