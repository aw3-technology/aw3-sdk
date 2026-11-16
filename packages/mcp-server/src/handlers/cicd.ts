import type { HandlerMap, RequiredArgsMap } from './types.js';

export const handlers: HandlerMap = {

  // ── Pipeline Triggers ────────────────────────────────────────────────────

  list_pipeline_triggers: ({ api }, a) =>
    api.get('/pipeline-triggers', { pipelineId: a.pipelineId }),

  create_pipeline_trigger: ({ api }, a) =>
    api.post('/pipeline-triggers', {
      pipelineId: a.pipelineId, eventType: a.eventType,
      conditions: a.conditions, debounceMs: a.debounceMs,
    }),

  get_pipeline_trigger: ({ api }, a) =>
    api.get(`/pipeline-triggers/${a.id}`),

  delete_pipeline_trigger: ({ api }, a) =>
    api.delete(`/pipeline-triggers/${a.id}`),

  enable_pipeline_trigger: ({ api }, a) =>
    api.post(`/pipeline-triggers/${a.id}/enable`),

  disable_pipeline_trigger: ({ api }, a) =>
    api.post(`/pipeline-triggers/${a.id}/disable`),

  test_pipeline_trigger: ({ api }, a) =>
    api.post(`/pipeline-triggers/${a.id}/test`, { event: a.event }),

  fire_pipeline_event: ({ api }, a) =>
    api.post('/pipeline-triggers/fire', { eventType: a.eventType, payload: a.payload }),

  list_trigger_event_types: ({ api }) =>
    api.get('/pipeline-triggers/event-types'),

  // ── Build Cache ────────────────────────────────────────────────────────

  get_build_cache_status: ({ api }) =>
    api.get('/build-cache/status'),

  get_build_cache_analytics: ({ api }) =>
    api.get('/build-cache/analytics'),

  list_build_cache_entries: ({ api }, a) =>
    api.get('/build-cache', { tag: a.tag }),

  purge_build_cache: ({ api }) =>
    api.delete('/build-cache'),

  evict_build_cache_lru: ({ api }) =>
    api.post('/build-cache/evict'),

  evict_build_cache_expired: ({ api }) =>
    api.post('/build-cache/evict-expired'),

  // ── Preview Environments ───────────────────────────────────────────────

  list_preview_environments: ({ api }) =>
    api.get('/previews'),

  create_preview_for_pr: ({ api }, a) =>
    api.post('/previews/create-for-pr', { prNumber: a.prNumber, branch: a.branch, serviceId: a.serviceId }),

  get_preview_status: ({ api }, a) =>
    api.get(`/previews/pr/${a.prNumber}/status`),

  delete_preview_for_pr: ({ api }, a) =>
    api.delete(`/previews/pr/${a.prNumber}`),

  // ── Terraform & IaC ───────────────────────────────────────────────────

  export_terraform_state: ({ api }) =>
    api.post('/terraform/export'),

  get_terraform_provider: ({ api }) =>
    api.get('/terraform/provider'),

  export_pulumi_code: ({ api }) =>
    api.post('/pulumi/export'),

  get_pulumi_provider: ({ api }) =>
    api.get('/pulumi/provider'),

  // ── Workflows ─────────────────────────────────────────────────────────

  list_workflows: ({ api }) =>
    api.get('/workflows'),

  get_workflow: ({ api }, a) =>
    api.get(`/workflows/${a.id}`),

  start_workflow: ({ api }, a) =>
    api.post('/workflows', { type: a.type, params: a.params }),

  cancel_workflow: ({ api }, a) =>
    api.post(`/workflows/${a.id}/cancel`),

  // ── Shadow Deployments ────────────────────────────────────────────────

  create_shadow_deploy: ({ api }, a) =>
    api.post('/shadow/deploy', { serviceId: a.serviceId, image: a.image, trafficPercent: a.trafficPercent }),

  get_shadow_status: ({ api }, a) =>
    api.get(`/shadow/status/${a.serviceId}`),

  get_shadow_comparison: ({ api }, a) =>
    api.get(`/shadow/comparison/${a.serviceId}`),

  promote_shadow: ({ api }, a) =>
    api.post(`/shadow/promote/${a.serviceId}`),

  list_shadow_history: ({ api }) =>
    api.get('/shadow/history'),

  // ── Deployment Locks ──────────────────────────────────────────────────

  list_deployment_locks: ({ api }) =>
    api.get('/deployment-locks'),

  create_deployment_lock: ({ api }, a) =>
    api.post('/deployment-locks', { serviceId: a.serviceId, environmentId: a.environmentId, reason: a.reason }),

  remove_deployment_lock: ({ api }, a) =>
    api.delete(`/deployment-locks/${a.id}`),

  check_deployment_lock: ({ api }, a) =>
    api.get('/deployment-locks/check', { serviceId: a.serviceId, environmentId: a.environmentId }),
};

export const requiredArgs: RequiredArgsMap = {
  // Pipeline Triggers
  create_pipeline_trigger: ['pipelineId', 'eventType'],
  get_pipeline_trigger: ['id'],
  delete_pipeline_trigger: ['id'],
  enable_pipeline_trigger: ['id'],
  disable_pipeline_trigger: ['id'],
  test_pipeline_trigger: ['id', 'event'],
  fire_pipeline_event: ['eventType', 'payload'],
  // Preview Environments
  create_preview_for_pr: ['prNumber', 'branch'],
  get_preview_status: ['prNumber'],
  delete_preview_for_pr: ['prNumber'],
  // Workflows
  get_workflow: ['id'],
  start_workflow: ['type', 'params'],
  cancel_workflow: ['id'],
  // Shadow
  create_shadow_deploy: ['serviceId'],
  get_shadow_status: ['serviceId'],
  get_shadow_comparison: ['serviceId'],
  promote_shadow: ['serviceId'],
  // Deployment Locks
  create_deployment_lock: ['reason'],
  remove_deployment_lock: ['id'],
};
