import type { Tool } from '@modelcontextprotocol/sdk/types.js';

// ── Distributed Traces ───────────────────────────────────────────────────────

export const traceTools: Tool[] = [
  {
    name: 'list_traces',
    description: 'List distributed traces with optional filtering by service, status, or trace ID.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Filter by service ID.' },
        status: { type: 'string', description: 'Filter by status (ok, error).' },
        traceId: { type: 'string', description: 'Search by trace ID.' },
        limit: { type: 'number', description: 'Max results.' },
      },
      required: [],
    },
  },
  {
    name: 'get_trace',
    description: 'Get a single distributed trace with full span tree hierarchy.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Trace ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'get_trace_metrics',
    description: 'Get aggregate trace metrics: error rate, latency percentiles, throughput.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_trace_waterfall',
    description: 'Get cross-cloud distributed trace waterfall view.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Trace ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'list_cross_cloud_traces',
    description: 'List traces that span multiple cloud providers.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_trace_cloud_coverage',
    description: 'Get per-cloud provider trace coverage statistics.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_trace_config',
    description: 'Get OTel/tracing configuration for the org.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'update_trace_config',
    description: 'Update OTel/tracing configuration.',
    inputSchema: {
      type: 'object',
      properties: {
        collectorEndpoint: { type: 'string', description: 'OTLP collector endpoint URL.' },
        samplingRate: { type: 'number', description: 'Sampling rate (0.0-1.0).' },
      },
      required: [],
    },
  },
];

// ── Chaos Engineering ────────────────────────────────────────────────────────

export const chaosTools: Tool[] = [
  {
    name: 'list_chaos_experiments',
    description: 'List chaos engineering experiments.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_chaos_experiment',
    description: 'Get chaos experiment details.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Experiment ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'create_chaos_experiment',
    description: 'Create a chaos engineering experiment (latency injection, pod kill, CPU stress, network partition, etc.).',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Experiment name.' },
        type: { type: 'string', description: 'Experiment type (latency, pod-kill, cpu-stress, network-partition, disk-fill).' },
        serviceId: { type: 'string', description: 'Target service ID.' },
        durationSec: { type: 'number', description: 'Duration in seconds.' },
        intensity: { type: 'number', description: 'Intensity (0-100).' },
      },
      required: ['name', 'type', 'serviceId'],
    },
  },
  {
    name: 'start_chaos_experiment',
    description: 'Start a chaos experiment.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Experiment ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'stop_chaos_experiment',
    description: 'Stop a running chaos experiment.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Experiment ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'get_chaos_results',
    description: 'Get results from a completed chaos experiment.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Experiment ID.' } },
      required: ['id'],
    },
  },
];

// ── Load Tests ───────────────────────────────────────────────────────────────

export const loadTestTools: Tool[] = [
  {
    name: 'list_load_tests',
    description: 'List load tests for the org.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_load_test',
    description: 'Get load test details and status.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Load test ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'create_load_test',
    description: 'Create and trigger a load test.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Test name.' },
        targetUrl: { type: 'string', description: 'Target URL to test.' },
        rps: { type: 'number', description: 'Requests per second.' },
        durationSec: { type: 'number', description: 'Duration in seconds.' },
        concurrency: { type: 'number', description: 'Number of concurrent connections.' },
      },
      required: ['name', 'targetUrl'],
    },
  },
  {
    name: 'rerun_load_test',
    description: 'Re-run an existing load test configuration.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Load test ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'cancel_load_test',
    description: 'Cancel a running load test.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Load test ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'get_load_test_results',
    description: 'Get structured results for a completed load test.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Load test ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'compare_load_tests',
    description: 'Compare results between two load test runs.',
    inputSchema: {
      type: 'object',
      properties: {
        a: { type: 'string', description: 'First test run ID.' },
        b: { type: 'string', description: 'Second test run ID.' },
      },
      required: ['a', 'b'],
    },
  },
];

// ── Status Page ──────────────────────────────────────────────────────────────

export const statusPageTools: Tool[] = [
  {
    name: 'get_status_page',
    description: 'Get the org status page configuration.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'update_status_page',
    description: 'Create or update the status page configuration.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Status page name.' },
        slug: { type: 'string', description: 'Public URL slug.' },
        description: { type: 'string', description: 'Status page description.' },
      },
      required: [],
    },
  },
  {
    name: 'list_status_page_components',
    description: 'List status page components.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_status_page_component',
    description: 'Add a component to the status page.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Component name.' },
        serviceId: { type: 'string', description: 'Linked service ID (optional).' },
      },
      required: ['name'],
    },
  },
  {
    name: 'list_status_page_incidents',
    description: 'List status page incidents.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_status_page_incident',
    description: 'Create a status page incident.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Incident title.' },
        status: { type: 'string', description: 'Status (investigating, identified, monitoring, resolved).' },
        componentIds: { type: 'array', items: { type: 'string' }, description: 'Affected component IDs.' },
        message: { type: 'string', description: 'Incident message.' },
      },
      required: ['title', 'status'],
    },
  },
  {
    name: 'post_status_incident_update',
    description: 'Post an update to a status page incident.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Incident ID.' },
        status: { type: 'string', description: 'New status.' },
        message: { type: 'string', description: 'Update message.' },
      },
      required: ['id', 'message'],
    },
  },
  {
    name: 'list_maintenance_windows',
    description: 'List scheduled maintenance windows.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_maintenance_window',
    description: 'Create a scheduled maintenance window.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Maintenance title.' },
        startsAt: { type: 'string', description: 'ISO 8601 start time.' },
        endsAt: { type: 'string', description: 'ISO 8601 end time.' },
        componentIds: { type: 'array', items: { type: 'string' }, description: 'Affected component IDs.' },
      },
      required: ['title', 'startsAt', 'endsAt'],
    },
  },
];

// ── Observability Integrations ───────────────────────────────────────────────

export const observabilityIntegrationTools: Tool[] = [
  {
    name: 'list_observability_integrations',
    description: 'List configured observability integrations (Viziera, Datadog, New Relic, Grafana, etc.).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'configure_observability_integration',
    description: 'Create or update an observability integration.',
    inputSchema: {
      type: 'object',
      properties: {
        provider: { type: 'string', description: 'Provider: viziera (recommended, built by AW3), datadog, newrelic or grafana.' },
        apiKey: { type: 'string', description: 'API key. For viziera, the ingest key (vz_ingest_…).' },
        endpoint: { type: 'string', description: 'Endpoint URL.' },
        forwardMetrics: { type: 'boolean', description: 'Enable metrics forwarding.' },
      },
      required: ['provider'],
    },
  },
  {
    name: 'remove_observability_integration',
    description: 'Remove an observability integration.',
    inputSchema: {
      type: 'object',
      properties: { provider: { type: 'string', description: 'Provider name.' } },
      required: ['provider'],
    },
  },
  {
    name: 'test_observability_integration',
    description: 'Test connectivity to a configured observability provider.',
    inputSchema: {
      type: 'object',
      properties: { provider: { type: 'string', description: 'Provider name.' } },
      required: ['provider'],
    },
  },
  {
    name: 'sync_datadog_monitors',
    description: 'Pull Datadog monitors into AW3 alert rules.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_grafana_datasource_config',
    description: 'Generate Grafana datasource configuration YAML for AW3.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

// ── Benchmarks ───────────────────────────────────────────────────────────────

export const benchmarkTools: Tool[] = [
  {
    name: 'get_benchmark_leaderboard',
    description: 'Get provider benchmark leaderboard sorted by composite score.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_benchmark_history',
    description: 'Get benchmark history for a specific provider.',
    inputSchema: {
      type: 'object',
      properties: { provider: { type: 'string', description: 'Provider name.' } },
      required: ['provider'],
    },
  },
  {
    name: 'run_benchmark',
    description: 'Trigger a benchmark run across providers.',
    inputSchema: {
      type: 'object',
      properties: {
        provider: { type: 'string', description: 'Specific provider (optional, runs all if omitted).' },
        region: { type: 'string', description: 'Specific region (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'compare_benchmarks',
    description: 'Compare benchmark results for specific providers.',
    inputSchema: {
      type: 'object',
      properties: {
        providers: { type: 'string', description: 'Comma-separated provider names.' },
      },
      required: ['providers'],
    },
  },
];

// ── Log Search (AI-powered) ──────────────────────────────────────────────────

export const logSearchTools: Tool[] = [
  {
    name: 'semantic_log_search',
    description: 'AI-powered semantic log search. Understands natural language queries across all log sources.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Natural language search query.' },
        serviceId: { type: 'string', description: 'Filter by service ID (optional).' },
        from: { type: 'string', description: 'ISO 8601 start time (optional).' },
        to: { type: 'string', description: 'ISO 8601 end time (optional).' },
      },
      required: ['query'],
    },
  },
  {
    name: 'detect_log_anomalies',
    description: 'Run AI anomaly detection on log lines. Detects unusual patterns and error spikes.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        lines: { type: 'array', items: { type: 'string' }, description: 'Log lines to analyze.' },
      },
      required: ['serviceId'],
    },
  },
];
