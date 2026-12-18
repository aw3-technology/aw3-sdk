import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const deploymentTools: Tool[] = [
  {
    name: 'list_deployments',
    description: 'List recent deployments with status, commit SHA, strategy, and timestamps.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Filter by service ID.' },
        limit: { type: 'number', description: 'Max results (default 20, max 100).' },
      },
      required: [],
    },
  },
  {
    name: 'get_deployment',
    description: 'Get the full details of a specific deployment.',
    inputSchema: {
      type: 'object',
      properties: {
        deploymentId: { type: 'string', description: 'Deployment ID.' },
      },
      required: ['deploymentId'],
    },
  },
  {
    name: 'deploy_service',
    description:
      'Trigger a new deployment for a service. Supports standard, blue-green, and canary strategies.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID to deploy.' },
        commitSha: { type: 'string', description: 'Git commit SHA (optional).' },
        commitMessage: { type: 'string', description: 'Commit message for audit trail (optional).' },
        branch: { type: 'string', description: 'Branch to build when no commitSha is given (optional; default: the project default branch).' },
        targetId: { type: 'string', description: 'Deploy to only this provider target (optional; default: every active target). See list_targets.' },
        strategy: { type: 'string', enum: ['standard', 'blue-green', 'canary'], description: 'Deployment strategy.' },
        canaryPercent: { type: 'number', description: 'Initial canary traffic % (1–100). Only for canary strategy.' },
      },
      required: ['serviceId'],
    },
  },
  {
    name: 'rollback_deployment',
    description: 'Roll back a deployment to the most recent successful deployment or a specific target.',
    inputSchema: {
      type: 'object',
      properties: {
        deploymentId: { type: 'string', description: 'Deployment ID to roll back FROM.' },
        targetDeploymentId: { type: 'string', description: 'Specific deployment ID to roll back TO (optional).' },
      },
      required: ['deploymentId'],
    },
  },
  {
    name: 'get_deployment_logs',
    description: 'Fetch build and deployment logs for a specific deployment.',
    inputSchema: {
      type: 'object',
      properties: {
        deploymentId: { type: 'string', description: 'Deployment ID.' },
      },
      required: ['deploymentId'],
    },
  },
  {
    name: 'get_deployment_diff',
    description: 'Compare two deployments: commit, image, config and environment differences.',
    inputSchema: {
      type: 'object',
      properties: {
        deploymentIdA: { type: 'string', description: 'First (usually older) deployment ID.' },
        deploymentIdB: { type: 'string', description: 'Second (usually newer) deployment ID.' },
      },
      required: ['deploymentIdA', 'deploymentIdB'],
    },
  },
  {
    name: 'list_scheduled_deployments',
    description: 'List all scheduled (future) deployments.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Filter by service ID (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'create_scheduled_deployment',
    description: 'Schedule a deployment for a future time.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        scheduledAt: { type: 'string', description: 'ISO 8601 datetime for deployment (e.g. "2026-04-01T03:00:00Z").' },
        commitSha: { type: 'string', description: 'Git commit SHA (optional).' },
        branch: { type: 'string', description: 'Branch to deploy from (optional).' },
        strategy: { type: 'string', enum: ['standard', 'blue-green', 'canary'], description: 'Deployment strategy.' },
      },
      required: ['serviceId', 'scheduledAt'],
    },
  },
  {
    name: 'cancel_scheduled_deployment',
    description: 'Cancel a scheduled deployment.',
    inputSchema: {
      type: 'object',
      properties: {
        scheduledDeploymentId: { type: 'string', description: 'Scheduled deployment ID.' },
      },
      required: ['scheduledDeploymentId'],
    },
  },
];

export const promotionTools: Tool[] = [
  {
    name: 'list_promotions',
    description: 'List environment promotions (e.g. staging → production) with approval status.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Filter by service ID (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'create_promotion',
    description: 'Promote a service deployment from one environment to another (e.g. staging → production).',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        sourceEnvironmentId: { type: 'string', description: 'Source environment ID.' },
        targetEnvironmentId: { type: 'string', description: 'Target environment ID.' },
      },
      required: ['serviceId', 'sourceEnvironmentId', 'targetEnvironmentId'],
    },
  },
  {
    name: 'approve_promotion',
    description: 'Approve a pending promotion.',
    inputSchema: {
      type: 'object',
      properties: {
        promotionId: { type: 'string', description: 'Promotion ID.' },
      },
      required: ['promotionId'],
    },
  },
  {
    name: 'list_promotion_rules',
    description: 'List promotion rules that gate environment promotions (required checks, approvers, etc.).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

export const canaryTools: Tool[] = [
  {
    name: 'start_canary_analysis',
    description: 'Start a canary analysis comparing canary vs baseline metrics for a deployment.',
    inputSchema: {
      type: 'object',
      properties: {
        deploymentId: { type: 'string', description: 'Canary deployment ID.' },
        baselineDeploymentId: { type: 'string', description: 'Baseline deployment ID to compare against.' },
        metrics: { type: 'array', items: { type: 'string' }, description: 'Metrics to compare (e.g. ["error_rate", "latency_p99", "cpu"]).' },
      },
      required: ['deploymentId'],
    },
  },
  {
    name: 'get_canary_analysis',
    description: 'Get results of a canary analysis: metric comparisons, pass/fail verdict, and confidence score.',
    inputSchema: {
      type: 'object',
      properties: {
        analysisId: { type: 'string', description: 'Canary analysis ID.' },
      },
      required: ['analysisId'],
    },
  },
];

export const deployHookTools: Tool[] = [
  {
    name: 'list_deploy_hooks',
    description: 'List pre/post deployment hooks (scripts, webhooks, notifications that run around deployments).',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Filter by service ID (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'create_deploy_hook',
    description: 'Create a deployment hook that runs before or after deployments.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        name: { type: 'string', description: 'Hook name.' },
        type: { type: 'string', enum: ['pre-deploy', 'post-deploy'], description: 'When to run.' },
        action: { type: 'string', enum: ['webhook', 'script', 'notification'], description: 'Action type.' },
        config: { type: 'object', description: 'Hook configuration (URL for webhook, command for script, etc.).' },
      },
      required: ['serviceId', 'name', 'type', 'action'],
    },
  },
  {
    name: 'test_deploy_hook',
    description: 'Test-fire a deployment hook to verify it works.',
    inputSchema: {
      type: 'object',
      properties: {
        hookId: { type: 'string', description: 'Deploy hook ID.' },
      },
      required: ['hookId'],
    },
  },
];

export const bulkTools: Tool[] = [
  {
    name: 'bulk_deploy',
    description: 'Deploy multiple services at once. Useful for rolling out changes across an entire environment.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceIds: { type: 'array', items: { type: 'string' }, description: 'Service IDs to deploy.' },
        branch: { type: 'string', description: 'Branch to deploy from (optional).' },
        strategy: { type: 'string', enum: ['standard', 'blue-green', 'canary'], description: 'Deployment strategy.' },
      },
      required: ['serviceIds'],
    },
  },
  {
    name: 'bulk_upsert_secrets',
    description: 'Create or update multiple secrets at once in an environment.',
    inputSchema: {
      type: 'object',
      properties: {
        environmentId: { type: 'string', description: 'Environment ID.' },
        secrets: {
          type: 'array',
          items: { type: 'object', properties: { key: { type: 'string' }, value: { type: 'string' } }, required: ['key', 'value'] },
          description: 'Array of {key, value} pairs.',
        },
      },
      required: ['environmentId', 'secrets'],
    },
  },
  {
    name: 'bulk_tag_services',
    description: 'Apply tags to multiple services for cost attribution and organization.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceIds: { type: 'array', items: { type: 'string' }, description: 'Service IDs to tag.' },
        tags: { type: 'object', description: 'Key-value tag pairs (e.g. {"team": "payments", "tier": "critical"}).', additionalProperties: { type: 'string' } },
      },
      required: ['serviceIds', 'tags'],
    },
  },
  {
    name: 'get_bulk_operations_history',
    description: 'Get history of past bulk operations with status and results.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Max results.' },
      },
      required: [],
    },
  },
];
