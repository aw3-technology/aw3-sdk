import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const integrationTools: Tool[] = [
  {
    name: 'list_integrations',
    description: 'List all configured integrations (Slack, PagerDuty, Datadog, GitHub, etc.) with status.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'send_notification',
    description: 'Send a notification through a configured channel (Slack, Teams, Discord, email, webhook).',
    inputSchema: {
      type: 'object',
      properties: {
        channel: { type: 'string', enum: ['slack', 'teams', 'discord', 'email', 'webhook'], description: 'Channel type.' },
        message: { type: 'string', description: 'Notification message.' },
        channelId: { type: 'string', description: 'Specific channel/room ID (optional, uses default if omitted).' },
      },
      required: ['channel', 'message'],
    },
  },
  {
    name: 'list_webhooks',
    description: 'List outbound webhook configurations with delivery status.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

export const providerTools: Tool[] = [
  {
    name: 'list_providers',
    description: 'List all registered cloud provider accounts with type, status, and region.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Max results.' },
      },
      required: [],
    },
  },
  {
    name: 'get_provider_health',
    description: 'Get health status of all registered cloud provider accounts.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'check_provider_health',
    description: 'Run an on-demand credential health check for a specific provider account.',
    inputSchema: {
      type: 'object',
      properties: {
        providerId: { type: 'string', description: 'Provider account ID.' },
      },
      required: ['providerId'],
    },
  },
];

export const featureFlagTools: Tool[] = [
  {
    name: 'list_feature_flags',
    description: 'List all feature flags with their current state (enabled/disabled), rollout percentage, and targeting rules.',
    inputSchema: {
      type: 'object',
      properties: {
        environmentId: { type: 'string', description: 'Filter by environment (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'get_feature_flag',
    description: 'Get detailed information about a single feature flag.',
    inputSchema: {
      type: 'object',
      properties: {
        flagId: { type: 'string', description: 'Feature flag ID.' },
      },
      required: ['flagId'],
    },
  },
  {
    name: 'toggle_feature_flag',
    description: 'Enable or disable a feature flag.',
    inputSchema: {
      type: 'object',
      properties: {
        flagId: { type: 'string', description: 'Feature flag ID.' },
        enabled: { type: 'boolean', description: 'true to enable, false to disable.' },
      },
      required: ['flagId', 'enabled'],
    },
  },
  {
    name: 'create_feature_flag',
    description: 'Create a new feature flag.',
    inputSchema: {
      type: 'object',
      properties: {
        key: { type: 'string', description: 'Flag key (e.g. "new-checkout-flow").' },
        name: { type: 'string', description: 'Display name.' },
        description: { type: 'string', description: 'Description of what this flag controls.' },
        environmentId: { type: 'string', description: 'Environment ID.' },
        enabled: { type: 'boolean', description: 'Initial state (default false).' },
        rolloutPercentage: { type: 'number', description: 'Initial rollout % (0–100, default 0).' },
      },
      required: ['key', 'name'],
    },
  },
];

export const gitopsTools: Tool[] = [
  {
    name: 'get_drift_status',
    description: 'Get drift detection status: lists any configuration drift between desired state and live infrastructure.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Filter by service ID (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'sync_drift',
    description: 'Trigger a drift sync to reconcile live state with the desired state in Git.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID to sync.' },
      },
      required: ['serviceId'],
    },
  },
  {
    name: 'list_gitops_connections',
    description: 'List GitOps connections (GitHub, GitLab, Bitbucket, ADO) with sync status.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];
