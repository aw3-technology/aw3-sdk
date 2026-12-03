import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const integrationTools: Tool[] = [
  {
    name: 'list_integrations',
    description: 'Show the connection status of each integration (Slack, Teams, Discord, PagerDuty, Opsgenie, Datadog, New Relic, GitLab, Bitbucket, Azure DevOps, Jenkins, issue tracker).',
    inputSchema: { type: 'object', properties: {}, required: [] },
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
    description: 'List recent org-wide drift scan reports (drifted, missing and unmanaged resource counts) plus a summary.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Max reports (default 20, max 100).' },
      },
      required: [],
    },
  },
  {
    name: 'sync_drift',
    description: 'Reconcile all drifted/missing resources in a drift report back to the desired state (admin only).',
    inputSchema: {
      type: 'object',
      properties: {
        reportId: { type: 'string', description: 'Drift report ID (from get_drift_status).' },
      },
      required: ['reportId'],
    },
  },
  {
    name: 'list_gitops_connections',
    description: 'List GitOps controller connections (Argo CD, Flux, Spinnaker) with their status.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];
