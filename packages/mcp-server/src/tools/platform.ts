import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const platformTools: Tool[] = [
  {
    name: 'search_help',
    description:
      'How to do anything in AW3, on every surface: where each page and control is (desktop sidebar, phone navigation, ' +
      'Cmd/Ctrl+K command palette), and the CLI commands, REST endpoints, SDK calls and MCP tools for the same task, plus ' +
      'getting started, API tokens, roles, billing and which platforms are available. Use it to answer "how do I…" or ' +
      '"where is…" questions and to tell a user the steps; the top result comes back in full.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The question in plain words, e.g. "create an API token", "set up a custom domain".' },
        limit: { type: 'number', description: 'Max topics (default 5, max 10).' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_help_topic',
    description: 'One AW3 help topic in full, by id from search_help ("guide:cli", "page:/deployments", "cli:deploy") or by an app page path ("/costs?tab=billing").',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Topic id or app page path.' } },
      required: ['id'],
    },
  },
  {
    name: 'global_search',
    description:
      'Search across all resources: services, deployments, secrets, domains, pipelines, incidents, audit logs. ' +
      'Returns matched resources grouped by type.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search term.' },
        types: {
          type: 'array',
          items: { type: 'string' },
          description: 'Filter to specific resource types (optional).',
        },
        limit: { type: 'number', description: 'Max results per type.' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_activity_feed',
    description: 'Get the recent activity feed: deployments, config changes, incidents, and team actions.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Number of recent activities (default 50, max 200).' },
        type: { type: 'string', description: 'Filter by activity type (e.g. "deployment", "incident", "config").' },
        serviceId: { type: 'string', description: 'Filter by service ID (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'get_platform_status',
    description: 'Get the public platform status page: overall status and per-component health.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_changelog',
    description: 'Get recent platform changelog entries: new features, fixes, and improvements.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Number of entries (default 10).' },
      },
      required: [],
    },
  },
  {
    name: 'get_usage_analytics',
    description: 'Get the org usage overview: deployments and activity this month vs last month and the past week.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

export const serviceCatalogTools: Tool[] = [
  {
    name: 'get_service_catalog',
    description: 'Get the service catalog: all services with owners, tags, tier, dependencies, and operational metadata.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'update_service_catalog_entry',
    description: 'Update a service\'s catalog metadata: owner, tier, tags, description, links.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        owner: { type: 'string', description: 'Owning team or user.' },
        tier: { type: 'string', enum: ['critical', 'high', 'medium', 'low'], description: 'Service tier.' },
        tags: { type: 'object', description: 'Metadata tags.', additionalProperties: { type: 'string' } },
        description: { type: 'string', description: 'Service description.' },
      },
      required: ['serviceId'],
    },
  },
  {
    name: 'get_service_scorecard',
    description: 'Get a service\'s scorecard: reliability, security, documentation, and operational readiness scores.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
      },
      required: ['serviceId'],
    },
  },
  {
    name: 'get_platform_scorecards',
    description: 'Get platform-wide service scorecards: aggregate scores and rankings across all services.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

export const templateTools: Tool[] = [
  {
    name: 'list_blueprints',
    description: 'List available infrastructure blueprints (pre-configured stacks like MERN, Rails, etc.).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_blueprint',
    description: 'Get a blueprint\'s details: services, environment config, and required secrets.',
    inputSchema: {
      type: 'object',
      properties: {
        blueprintId: { type: 'string', description: 'Blueprint ID.' },
      },
      required: ['blueprintId'],
    },
  },
  {
    name: 'list_templates',
    description: 'List marketplace templates with categories and popularity.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

export const targetPolicyTools: Tool[] = [
  {
    name: 'list_targets',
    description: 'List deployment targets (cloud resources a service can deploy to) with provider, region, and status.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_target',
    description: 'Get details of a specific deployment target.',
    inputSchema: {
      type: 'object',
      properties: {
        targetId: { type: 'string', description: 'Target ID.' },
      },
      required: ['targetId'],
    },
  },
  {
    name: 'create_target',
    description: 'Add a deployment target: the provider account and region a service deploys to. A service needs at least one before it can be deployed. Requires an org admin. list_providers returns account IDs and the regions each supports.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        providerAccountId: { type: 'string', description: 'Connected provider account ID.' },
        region: { type: 'string', description: 'Provider region, e.g. "us-east-1" (AWS) or "iad1" (Vercel).' },
        weight: { type: 'number', description: 'Share of traffic, 0-100 (default 100). Use 0 when adding to a service that already has targets.' },
      },
      required: ['serviceId', 'providerAccountId', 'region'],
    },
  },
  {
    name: 'list_policies',
    description: 'List deployment and governance policies (deployment windows, required approvals, resource limits, etc.).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_policy',
    description: 'Create a governance policy.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Policy name.' },
        type: { type: 'string', description: 'Policy type (e.g. "deployment-window", "approval-required", "resource-limit").' },
        rules: { type: 'object', description: 'Policy rules configuration.' },
        scope: { type: 'object', description: 'Scope: { projectId?, environmentId?, serviceId? }.' },
      },
      required: ['name', 'type', 'rules'],
    },
  },
];

export const slaAddonTools: Tool[] = [
  {
    name: 'get_sla_dashboard',
    description: 'Get the SLA dashboard: aggregate SLA compliance, breach count, and per-service status.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_service_slas',
    description: 'List SLA definitions with uptime targets, response time targets, and current compliance.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Filter by service (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'list_addon_catalog',
    description: 'List available managed addons (Redis, Kafka, Elasticsearch, etc.) from the marketplace.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_addon_instances',
    description: 'List provisioned addon instances with status and attached services.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'install_addon',
    description: 'Provision a managed addon instance and optionally attach it to a service.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Addon slug from catalog (e.g. "redis", "kafka").' },
        plan: { type: 'string', description: 'Plan name (e.g. "hobby", "pro").' },
        serviceId: { type: 'string', description: 'Attach to this service (optional).' },
        name: { type: 'string', description: 'Instance name (optional).' },
      },
      required: ['slug', 'plan'],
    },
  },
];

export const databaseTools: Tool[] = [
  {
    name: 'list_databases',
    description: 'List managed databases with engine, version, size, status, and connection info.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_database',
    description: 'Provision a new managed database.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Database name.' },
        engine: { type: 'string', enum: ['postgres', 'mysql', 'redis', 'mongodb'], description: 'Database engine.' },
        version: { type: 'string', description: 'Engine version (e.g. "16", "8.0").' },
        size: { type: 'string', description: 'Instance size (e.g. "small", "medium", "large").' },
        region: { type: 'string', description: 'Deployment region.' },
        highAvailability: { type: 'boolean', description: 'Enable HA with replicas (default false).' },
      },
      required: ['name', 'engine'],
    },
  },
  {
    name: 'get_database',
    description: 'Get detailed database info: connection string, size, metrics, replicas, and backup status.',
    inputSchema: {
      type: 'object',
      properties: {
        databaseId: { type: 'string', description: 'Database ID.' },
      },
      required: ['databaseId'],
    },
  },
  {
    name: 'delete_database',
    description: 'Delete a managed database. This is destructive and irreversible.',
    inputSchema: {
      type: 'object',
      properties: {
        databaseId: { type: 'string', description: 'Database ID.' },
      },
      required: ['databaseId'],
    },
  },
  {
    name: 'create_database_snapshot',
    description: 'Create a point-in-time snapshot/backup of a database.',
    inputSchema: {
      type: 'object',
      properties: {
        databaseId: { type: 'string', description: 'Database ID.' },
        label: { type: 'string', description: 'Snapshot label (optional).' },
      },
      required: ['databaseId'],
    },
  },
  {
    name: 'list_database_snapshots',
    description: 'List snapshots/backups for a database.',
    inputSchema: {
      type: 'object',
      properties: {
        databaseId: { type: 'string', description: 'Database ID.' },
      },
      required: ['databaseId'],
    },
  },
  {
    name: 'get_database_metrics',
    description: 'Get database performance metrics: CPU, memory, connections, query latency, replication lag.',
    inputSchema: {
      type: 'object',
      properties: {
        databaseId: { type: 'string', description: 'Database ID.' },
      },
      required: ['databaseId'],
    },
  },
];
