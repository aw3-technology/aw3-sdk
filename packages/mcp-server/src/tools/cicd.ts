import type { Tool } from '@modelcontextprotocol/sdk/types.js';

// ── Pipeline Triggers ────────────────────────────────────────────────────────

export const pipelineTriggerTools: Tool[] = [
  {
    name: 'list_pipeline_triggers',
    description: 'List event-driven pipeline triggers with conditions and fire counts.',
    inputSchema: {
      type: 'object',
      properties: {
        pipelineId: { type: 'string', description: 'Filter by pipeline ID (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'create_pipeline_trigger',
    description: 'Create an event-driven pipeline trigger with compound conditions (AND/OR).',
    inputSchema: {
      type: 'object',
      properties: {
        pipelineId: { type: 'string', description: 'Pipeline to trigger.' },
        eventType: { type: 'string', description: 'Event type (e.g. deployment.completed, alert.fired).' },
        conditions: { type: 'object', description: 'Compound condition tree (AND/OR/NOT with field operators).' },
        debounceMs: { type: 'number', description: 'Debounce window in milliseconds.' },
      },
      required: ['pipelineId', 'eventType'],
    },
  },
  {
    name: 'get_pipeline_trigger',
    description: 'Get a pipeline trigger by ID.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Trigger ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'delete_pipeline_trigger',
    description: 'Delete a pipeline trigger.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Trigger ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'enable_pipeline_trigger',
    description: 'Enable a pipeline trigger.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Trigger ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'disable_pipeline_trigger',
    description: 'Disable a pipeline trigger.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Trigger ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'test_pipeline_trigger',
    description: 'Dry-run a trigger against a sample event. Returns whether it would fire.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Trigger ID.' },
        event: { type: 'object', description: 'Sample event payload.' },
      },
      required: ['id', 'event'],
    },
  },
  {
    name: 'fire_pipeline_event',
    description: 'Fire an event and execute all matching pipeline triggers.',
    inputSchema: {
      type: 'object',
      properties: {
        eventType: { type: 'string', description: 'Event type.' },
        payload: { type: 'object', description: 'Event payload.' },
      },
      required: ['eventType', 'payload'],
    },
  },
  {
    name: 'list_trigger_event_types',
    description: 'List all supported trigger event types grouped by category.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

// ── Build Cache ──────────────────────────────────────────────────────────────

export const buildCacheTools: Tool[] = [
  {
    name: 'get_build_cache_status',
    description: 'Get build cache service status (size, entries, hit rate).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_build_cache_analytics',
    description: 'Get build cache analytics: hit rate, size stats, top artifacts, saved time.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_build_cache_entries',
    description: 'List build cache entries with metadata.',
    inputSchema: {
      type: 'object',
      properties: { tag: { type: 'string', description: 'Filter by tag (optional).' } },
      required: [],
    },
  },
  {
    name: 'purge_build_cache',
    description: 'Purge all build cache entries for the org.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'evict_build_cache_lru',
    description: 'Evict least-recently-used cache entries to free space.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'evict_build_cache_expired',
    description: 'Remove expired cache entries.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

// ── Preview Environments ─────────────────────────────────────────────────────

export const previewEnvTools: Tool[] = [
  {
    name: 'list_preview_environments',
    description: 'List all preview environments for the org.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_preview_for_pr',
    description: 'Create or update a preview environment for a GitHub PR.',
    inputSchema: {
      type: 'object',
      properties: {
        prNumber: { type: 'number', description: 'GitHub PR number.' },
        branch: { type: 'string', description: 'Branch name.' },
        serviceId: { type: 'string', description: 'Service ID.' },
      },
      required: ['prNumber', 'branch'],
    },
  },
  {
    name: 'get_preview_status',
    description: 'Get preview deployment status for a PR.',
    inputSchema: {
      type: 'object',
      properties: { prNumber: { type: 'number', description: 'GitHub PR number.' } },
      required: ['prNumber'],
    },
  },
  {
    name: 'delete_preview_for_pr',
    description: 'Delete preview environment for a PR.',
    inputSchema: {
      type: 'object',
      properties: { prNumber: { type: 'number', description: 'GitHub PR number.' } },
      required: ['prNumber'],
    },
  },
];

// ── Terraform & IaC ──────────────────────────────────────────────────────────

export const terraformTools: Tool[] = [
  {
    name: 'export_terraform_state',
    description: 'Export org resources as Terraform HCL state.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_terraform_provider',
    description: 'Get the AW3 Terraform provider schema/template.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'export_pulumi_code',
    description: 'Generate Pulumi TypeScript code for org resources.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_pulumi_provider',
    description: 'Get the AW3 Pulumi provider schema.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

// ── Workflows ────────────────────────────────────────────────────────────────

export const workflowTools: Tool[] = [
  {
    name: 'list_workflows',
    description: 'List workflow executions (deploy, failover, migrate, scale, rollback).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_workflow',
    description: 'Get workflow execution details.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Workflow ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'start_workflow',
    description: 'Start a new workflow execution.',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', description: 'Workflow type (deploy, multi-deploy, failover, migrate, scale, rollback).' },
        params: { type: 'object', description: 'Workflow parameters.' },
      },
      required: ['type', 'params'],
    },
  },
  {
    name: 'cancel_workflow',
    description: 'Cancel a pending or running workflow.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Workflow ID.' } },
      required: ['id'],
    },
  },
];

// ── Shadow Deployments ───────────────────────────────────────────────────────

export const shadowDeployTools: Tool[] = [
  {
    name: 'create_shadow_deploy',
    description: 'Create a shadow deployment that mirrors production traffic for testing.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        image: { type: 'string', description: 'Container image for shadow.' },
        trafficPercent: { type: 'number', description: 'Percentage of traffic to mirror (0-100).' },
      },
      required: ['serviceId'],
    },
  },
  {
    name: 'get_shadow_status',
    description: 'Get shadow deployment status and traffic mirroring state for a service.',
    inputSchema: {
      type: 'object',
      properties: { serviceId: { type: 'string', description: 'Service ID.' } },
      required: ['serviceId'],
    },
  },
  {
    name: 'get_shadow_comparison',
    description: 'Get comparison metrics between shadow and primary deployment.',
    inputSchema: {
      type: 'object',
      properties: { serviceId: { type: 'string', description: 'Service ID.' } },
      required: ['serviceId'],
    },
  },
  {
    name: 'promote_shadow',
    description: 'Promote a shadow deployment to primary.',
    inputSchema: {
      type: 'object',
      properties: { serviceId: { type: 'string', description: 'Service ID.' } },
      required: ['serviceId'],
    },
  },
  {
    name: 'list_shadow_history',
    description: 'List recent shadow deployment history.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

// ── Deployment Locks ─────────────────────────────────────────────────────────

export const deploymentLockTools: Tool[] = [
  {
    name: 'list_deployment_locks',
    description: 'List all active deployment locks for the org.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'create_deployment_lock',
    description: 'Create a deployment lock. While active, every new deploy (UI, API, git webhooks, promotions, agents) is refused with 423 DEPLOYMENT_LOCKED; rollbacks are still allowed. Scope: no IDs locks the whole org; environmentId alone locks that environment; serviceId locks that service (only in environmentId if both are given).',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID to lock (optional).' },
        environmentId: { type: 'string', description: 'Environment ID to lock (optional).' },
        reason: { type: 'string', description: 'Lock reason.' },
      },
      required: ['reason'],
    },
  },
  {
    name: 'remove_deployment_lock',
    description: 'Remove a deployment lock.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Lock ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'check_deployment_lock',
    description: 'Check if a deployment is locked for a given service/environment.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        environmentId: { type: 'string', description: 'Environment ID.' },
      },
      required: [],
    },
  },
];
