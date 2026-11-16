import type { ToolHandler, Args, HandlerMap, RequiredArgsMap } from './types.js';

// ── Monitoring & Observability ────────────────────────────────────────────

export const handlers: HandlerMap = {

  list_alert_rules: ({ api }, a) =>
    api.get('/alert-rules', { serviceId: a.serviceId, enabled: a.enabled }),

  create_alert_rule: ({ api }, a) =>
    api.post('/alert-rules', {
      serviceId: a.serviceId,
      name: a.name,
      metric: a.metric,
      operator: a.operator,
      threshold: a.threshold,
      duration: a.duration,
      severity: a.severity,
      channels: a.channels,
    }),

  delete_alert_rule: ({ api }, a) =>
    api.delete(`/alert-rules/${a.alertRuleId}`),

  list_incidents: ({ api }, a) =>
    api.get('/incidents', { status: a.status, serviceId: a.serviceId, limit: a.limit }),

  get_incident: ({ api }, a) =>
    api.get(`/incidents/${a.incidentId}`),

  acknowledge_incident: ({ api }, a) =>
    api.post(`/incidents/${a.incidentId}/acknowledge`, { message: a.message }),

  resolve_incident: ({ api }, a) =>
    api.post(`/incidents/${a.incidentId}/resolve`, { resolution: a.resolution }),

  get_dora_metrics: ({ api }, a) =>
    api.get('/dora', { projectId: a.projectId, from: a.from, to: a.to }),

  list_slos: ({ api }, a) =>
    api.get('/slo', { serviceId: a.serviceId }),

  get_error_budget: ({ api }, a) =>
    api.get(`/error-budget/${a.sloId}`),

  search_logs: ({ api }, a) =>
    api.post('/logs/semantic-search', {
      query: a.query,
      serviceId: a.serviceId,
      from: a.from,
      to: a.to,
      limit: a.limit,
    }),

  get_service_health: ({ api }, a) =>
    api.get('/health', { serviceId: a.serviceId }),

  // ── Custom Metrics ────────────────────────────────────────────────────────

  list_custom_metrics: ({ api }) =>
    api.get('/custom-metrics'),

  create_custom_metric: ({ api }, a) =>
    api.post('/custom-metrics', {
      name: a.name,
      type: a.type,
      unit: a.unit,
      description: a.description,
    }),

  query_metrics: ({ api }, a) =>
    api.get('/metrics/query', {
      name: a.metricName,
      from: a.from,
      to: a.to,
      serviceId: a.serviceId,
      aggregation: a.aggregation,
    }),

  // ── On-Call & Runbooks ────────────────────────────────────────────────────

  list_on_call_schedules: ({ api }) =>
    api.get('/on-call/schedules'),

  get_current_on_call: ({ api }) =>
    api.get('/on-call/who'),

  list_ai_runbooks: ({ api }, a) =>
    api.get(`/ai-runbooks/${a.serviceId}`),

  generate_ai_runbook: ({ api }, a) =>
    api.post(`/ai-runbooks/generate/${a.serviceId}`),

  // ── Profiling & Synthetic Testing ─────────────────────────────────────────

  get_profiling_hotspots: ({ api }, a) =>
    api.get(`/profiling/hotspots/${a.serviceId}`),

  list_synthetic_journeys: ({ api }) =>
    api.get('/synthetic/journeys'),

  run_synthetic_journey: ({ api }, a) =>
    api.post(`/synthetic/journeys/${a.journeyId}/run`),
};

export const requiredArgs: RequiredArgsMap = {
  // Monitoring
  create_alert_rule: ['serviceId', 'name', 'metric', 'operator', 'threshold'],
  delete_alert_rule: ['alertRuleId'],
  get_incident: ['incidentId'],
  acknowledge_incident: ['incidentId'],
  resolve_incident: ['incidentId'],
  get_error_budget: ['sloId'],
  search_logs: ['query'],
  get_service_health: ['serviceId'],
  // Custom Metrics
  create_custom_metric: ['name', 'type'],
  query_metrics: ['metricName'],
  // On-Call & Runbooks
  list_ai_runbooks: ['serviceId'],
  generate_ai_runbook: ['serviceId'],
  // Profiling
  get_profiling_hotspots: ['serviceId'],
  run_synthetic_journey: ['journeyId'],
};
