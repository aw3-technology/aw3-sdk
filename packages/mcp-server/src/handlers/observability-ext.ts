import type { HandlerMap, RequiredArgsMap } from './types.js';

export const handlers: HandlerMap = {

  // ── Distributed Traces ─────────────────────────────────────────────────

  list_traces: ({ api }, a) =>
    api.get('/traces', { serviceId: a.serviceId, status: a.status, traceId: a.traceId, limit: a.limit }),

  get_trace: ({ api }, a) =>
    api.get(`/traces/${a.id}`),

  get_trace_metrics: ({ api }) =>
    api.get('/traces/metrics'),

  get_trace_waterfall: ({ api }, a) =>
    api.get(`/traces/${a.id}/waterfall`),

  list_cross_cloud_traces: ({ api }) =>
    api.get('/traces/cross-cloud'),

  get_trace_cloud_coverage: ({ api }) =>
    api.get('/traces/cloud-coverage'),

  get_trace_config: ({ api }) =>
    api.get('/traces/config'),

  update_trace_config: ({ api }, a) =>
    api.put('/traces/config', { collectorEndpoint: a.collectorEndpoint, samplingRate: a.samplingRate }),

  // ── Chaos Engineering ──────────────────────────────────────────────────

  list_chaos_experiments: ({ api }) =>
    api.get('/chaos/experiments'),

  get_chaos_experiment: ({ api }, a) =>
    api.get(`/chaos/experiments/${a.id}`),

  create_chaos_experiment: ({ api }, a) =>
    api.post('/chaos/experiments', {
      name: a.name, type: a.type, serviceId: a.serviceId,
      durationSec: a.durationSec, intensity: a.intensity,
    }),

  start_chaos_experiment: ({ api }, a) =>
    api.post(`/chaos/experiments/${a.id}/start`),

  stop_chaos_experiment: ({ api }, a) =>
    api.post(`/chaos/experiments/${a.id}/stop`),

  get_chaos_results: ({ api }, a) =>
    api.get(`/chaos/experiments/${a.id}/results`),

  // ── Load Tests ─────────────────────────────────────────────────────────

  list_load_tests: ({ api }) =>
    api.get('/load-tests'),

  get_load_test: ({ api }, a) =>
    api.get(`/load-tests/${a.id}`),

  create_load_test: ({ api }, a) =>
    api.post('/load-tests', {
      name: a.name, targetUrl: a.targetUrl, rps: a.rps,
      durationSec: a.durationSec, concurrency: a.concurrency,
    }),

  rerun_load_test: ({ api }, a) =>
    api.post(`/load-tests/${a.id}/run`),

  cancel_load_test: ({ api }, a) =>
    api.delete(`/load-tests/${a.id}`),

  get_load_test_results: ({ api }, a) =>
    api.get(`/load-tests/${a.id}/results`),

  compare_load_tests: ({ api }, a) =>
    api.get('/load-tests/compare', { a: a.a, b: a.b }),

  // ── Status Page ────────────────────────────────────────────────────────

  get_status_page: ({ api }) =>
    api.get('/status-page'),

  update_status_page: ({ api }, a) =>
    api.post('/status-page', { name: a.name, slug: a.slug, description: a.description }),

  list_status_page_components: ({ api }) =>
    api.get('/status-page'),

  create_status_page_component: ({ api }, a) =>
    api.post('/status-page/components', { name: a.name, serviceId: a.serviceId }),

  list_status_page_incidents: ({ api }) =>
    api.get('/status-page/incidents'),

  create_status_page_incident: ({ api }, a) =>
    api.post('/status-page/incidents', {
      title: a.title, status: a.status, componentIds: a.componentIds, message: a.message,
    }),

  post_status_incident_update: ({ api }, a) =>
    api.post(`/status-page/incidents/${a.id}/updates`, { status: a.status, message: a.message }),

  list_maintenance_windows: ({ api }) =>
    api.get('/status-page/maintenance'),

  create_maintenance_window: ({ api }, a) =>
    api.post('/status-page/maintenance', {
      title: a.title, startsAt: a.startsAt, endsAt: a.endsAt, componentIds: a.componentIds,
    }),

  // ── Observability Integrations ─────────────────────────────────────────

  list_observability_integrations: ({ api }) =>
    api.get('/observability-integrations'),

  configure_observability_integration: ({ api }, a) =>
    api.post('/observability-integrations', {
      provider: a.provider, apiKey: a.apiKey, endpoint: a.endpoint, forwardMetrics: a.forwardMetrics,
    }),

  remove_observability_integration: ({ api }, a) =>
    api.delete(`/observability-integrations/${a.provider}`),

  test_observability_integration: ({ api }, a) =>
    api.post(`/observability-integrations/${a.provider}/test`),

  sync_datadog_monitors: ({ api }) =>
    api.post('/observability-integrations/datadog/sync-monitors'),

  get_grafana_datasource_config: ({ api }) =>
    api.get('/observability-integrations/grafana/datasource-config'),

  // ── Benchmarks ─────────────────────────────────────────────────────────

  get_benchmark_leaderboard: ({ api }) =>
    api.get('/benchmarks/leaderboard'),

  get_benchmark_history: ({ api }, a) =>
    api.get(`/benchmarks/history/${a.provider}`),

  run_benchmark: ({ api }, a) =>
    api.post('/benchmarks/run', { provider: a.provider, region: a.region }),

  compare_benchmarks: ({ api }, a) =>
    api.get('/benchmarks/compare', { providers: a.providers }),

  // ── Log Search ─────────────────────────────────────────────────────────

  semantic_log_search: ({ api }, a) =>
    api.post('/logs/semantic-search', { query: a.query, serviceId: a.serviceId, from: a.from, to: a.to }),

  detect_log_anomalies: ({ api }, a) =>
    api.post('/logs/anomaly-detect', { serviceId: a.serviceId, lines: a.lines }),
};

export const requiredArgs: RequiredArgsMap = {
  // Traces
  get_trace: ['id'],
  get_trace_waterfall: ['id'],
  // Chaos
  get_chaos_experiment: ['id'],
  create_chaos_experiment: ['name', 'type', 'serviceId'],
  start_chaos_experiment: ['id'],
  stop_chaos_experiment: ['id'],
  get_chaos_results: ['id'],
  // Load Tests
  get_load_test: ['id'],
  create_load_test: ['name', 'targetUrl'],
  rerun_load_test: ['id'],
  cancel_load_test: ['id'],
  get_load_test_results: ['id'],
  compare_load_tests: ['a', 'b'],
  // Status Page
  create_status_page_component: ['name'],
  create_status_page_incident: ['title', 'status'],
  post_status_incident_update: ['id', 'message'],
  create_maintenance_window: ['title', 'startsAt', 'endsAt'],
  // Observability Integrations
  configure_observability_integration: ['provider'],
  remove_observability_integration: ['provider'],
  test_observability_integration: ['provider'],
  // Benchmarks
  get_benchmark_history: ['provider'],
  compare_benchmarks: ['providers'],
  // Log Search
  semantic_log_search: ['query'],
  detect_log_anomalies: ['serviceId'],
};
