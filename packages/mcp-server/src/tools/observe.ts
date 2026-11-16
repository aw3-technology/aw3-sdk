import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const monitoringTools: Tool[] = [
  {
    name: 'list_alert_rules',
    description: 'List all configured alert rules with their conditions and notification channels.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Filter by service ID (optional).' },
        enabled: { type: 'boolean', description: 'Filter by enabled/disabled (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'create_alert_rule',
    description: 'Create a new alert rule for a service metric.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        name: { type: 'string', description: 'Alert rule name.' },
        metric: { type: 'string', description: 'Metric to monitor (e.g. "cpu_percent", "error_rate", "latency_p99").' },
        operator: { type: 'string', enum: ['gt', 'gte', 'lt', 'lte', 'eq'], description: 'Comparison operator.' },
        threshold: { type: 'number', description: 'Threshold value.' },
        duration: { type: 'string', description: 'How long condition must hold (e.g. "5m", "1h").' },
        severity: { type: 'string', enum: ['critical', 'warning', 'info'], description: 'Alert severity.' },
        channels: {
          type: 'array',
          items: { type: 'string' },
          description: 'Notification channel IDs (Slack, PagerDuty, email, etc.).',
        },
      },
      required: ['serviceId', 'name', 'metric', 'operator', 'threshold'],
    },
  },
  {
    name: 'delete_alert_rule',
    description: 'Delete an alert rule.',
    inputSchema: {
      type: 'object',
      properties: {
        alertRuleId: { type: 'string', description: 'Alert rule ID to delete.' },
      },
      required: ['alertRuleId'],
    },
  },
  {
    name: 'list_incidents',
    description: 'List incidents (active, resolved, or all) with severity and affected services.',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['active', 'acknowledged', 'resolved', 'all'], description: 'Filter by status (default "active").' },
        serviceId: { type: 'string', description: 'Filter by affected service (optional).' },
        limit: { type: 'number', description: 'Max results.' },
      },
      required: [],
    },
  },
  {
    name: 'get_incident',
    description: 'Get detailed incident information including timeline, affected services, and root cause.',
    inputSchema: {
      type: 'object',
      properties: {
        incidentId: { type: 'string', description: 'Incident ID.' },
      },
      required: ['incidentId'],
    },
  },
  {
    name: 'acknowledge_incident',
    description: 'Acknowledge an active incident.',
    inputSchema: {
      type: 'object',
      properties: {
        incidentId: { type: 'string', description: 'Incident ID.' },
        message: { type: 'string', description: 'Acknowledgment note (optional).' },
      },
      required: ['incidentId'],
    },
  },
  {
    name: 'resolve_incident',
    description: 'Mark an incident as resolved.',
    inputSchema: {
      type: 'object',
      properties: {
        incidentId: { type: 'string', description: 'Incident ID.' },
        resolution: { type: 'string', description: 'Resolution summary.' },
      },
      required: ['incidentId'],
    },
  },
  {
    name: 'get_dora_metrics',
    description:
      'Get DORA metrics: deployment frequency, lead time for changes, change failure rate, and time to restore.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID (optional, defaults to org-wide).' },
        from: { type: 'string', description: 'ISO 8601 start date.' },
        to: { type: 'string', description: 'ISO 8601 end date.' },
      },
      required: [],
    },
  },
  {
    name: 'list_slos',
    description: 'List SLO definitions with current compliance status and error budgets.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Filter by service ID (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'get_error_budget',
    description: 'Get error budget remaining for an SLO, including burn rate and estimated exhaustion date.',
    inputSchema: {
      type: 'object',
      properties: {
        sloId: { type: 'string', description: 'SLO ID.' },
      },
      required: ['sloId'],
    },
  },
  {
    name: 'search_logs',
    description: 'Search application logs with semantic or text query. Returns matching log entries.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query (supports text, regex, or semantic search).' },
        serviceId: { type: 'string', description: 'Filter by service ID (optional).' },
        from: { type: 'string', description: 'ISO 8601 start time.' },
        to: { type: 'string', description: 'ISO 8601 end time.' },
        limit: { type: 'number', description: 'Max results (default 50).' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_service_health',
    description: 'Get health check results for a service: uptime, latency, error rate, and status.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
      },
      required: ['serviceId'],
    },
  },
];

export const customMetricTools: Tool[] = [
  {
    name: 'list_custom_metrics',
    description: 'List custom metric definitions (user-defined metrics beyond built-in infrastructure metrics).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_custom_metric',
    description: 'Define a new custom metric for tracking application-specific data.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Metric name (e.g. "checkout_success_rate").' },
        type: { type: 'string', enum: ['counter', 'gauge', 'histogram'], description: 'Metric type.' },
        unit: { type: 'string', description: 'Unit of measurement (e.g. "ms", "percent", "count").' },
        description: { type: 'string', description: 'Metric description.' },
      },
      required: ['name', 'type'],
    },
  },
  {
    name: 'query_metrics',
    description: 'Query metric time-series data with filters and aggregation.',
    inputSchema: {
      type: 'object',
      properties: {
        metricName: { type: 'string', description: 'Metric name to query.' },
        from: { type: 'string', description: 'ISO 8601 start time.' },
        to: { type: 'string', description: 'ISO 8601 end time.' },
        serviceId: { type: 'string', description: 'Filter by service (optional).' },
        aggregation: { type: 'string', enum: ['avg', 'sum', 'min', 'max', 'p50', 'p95', 'p99'], description: 'Aggregation function.' },
      },
      required: ['metricName'],
    },
  },
];

export const oncallTools: Tool[] = [
  {
    name: 'list_on_call_schedules',
    description: 'List on-call schedules with rotations and current on-call person.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_current_on_call',
    description: 'Get who is currently on-call across all schedules.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_ai_runbooks',
    description: 'List AI-generated runbooks for a service: auto-documented operational procedures.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
      },
      required: ['serviceId'],
    },
  },
  {
    name: 'generate_ai_runbook',
    description: 'Generate an AI runbook for a service by analyzing its incidents, metrics, and deployment patterns.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
      },
      required: ['serviceId'],
    },
  },
];

export const profilingTools: Tool[] = [
  {
    name: 'get_profiling_hotspots',
    description: 'Get CPU/memory profiling hotspots for a service: top functions by resource consumption.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
      },
      required: ['serviceId'],
    },
  },
  {
    name: 'list_synthetic_journeys',
    description: 'List synthetic monitoring journeys: automated user-flow tests that run on a schedule.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'run_synthetic_journey',
    description: 'Trigger an on-demand run of a synthetic journey to test a user flow.',
    inputSchema: {
      type: 'object',
      properties: {
        journeyId: { type: 'string', description: 'Synthetic journey ID.' },
      },
      required: ['journeyId'],
    },
  },
];
