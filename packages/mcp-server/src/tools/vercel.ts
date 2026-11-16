import type { Tool } from '@modelcontextprotocol/sdk/types.js';

/**
 * MCP tool definitions for AW3-managed Vercel projects.
 * These map 1:1 onto the /vercel-cloud/* REST routes on the AW3 API.
 */
export const vercelTools: Tool[] = [
  {
    name: 'vercel_status',
    description:
      'Check whether AW3 Vercel Cloud is configured on this AW3 instance and what per-plan project quotas apply.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'vercel_check_quota',
    description: 'Show how many AW3-managed Vercel projects this org has vs the plan limit (starter=3, pro=15, enterprise=100).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'vercel_list_projects',
    description:
      'List all AW3-managed Vercel projects belonging to this org. Each org gets isolated projects in the shared AW3 Vercel account, namespaced as "aw3-{orgSlug}-{appName}".',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'vercel_get_project',
    description: 'Get details for a single Vercel project (framework, latest deployment URL, timestamps).',
    inputSchema: {
      type: 'object',
      properties: { projectId: { type: 'string', description: 'Vercel project ID.' } },
      required: ['projectId'],
    },
  },
  {
    name: 'vercel_create_project',
    description:
      'Create a new AW3-managed Vercel project. Idempotent — returns the existing project if one with the same name already exists. The project will be named "aw3-{orgSlug}-{appName}".',
    inputSchema: {
      type: 'object',
      properties: {
        appName: { type: 'string', description: 'Short app name (sanitized + namespaced).' },
        framework: { type: 'string', description: 'Vercel framework preset (nextjs, vite, astro, etc.).' },
        buildCommand: { type: 'string', description: 'Override build command.' },
        outputDirectory: { type: 'string', description: 'Override output directory.' },
        installCommand: { type: 'string', description: 'Override install command.' },
        rootDirectory: { type: 'string', description: 'Monorepo root subdirectory.' },
      },
      required: ['appName'],
    },
  },
  {
    name: 'vercel_delete_project',
    description: 'Permanently delete a Vercel project and all its deployments. This cannot be undone.',
    inputSchema: {
      type: 'object',
      properties: { projectId: { type: 'string', description: 'Vercel project ID.' } },
      required: ['projectId'],
    },
  },
  {
    name: 'vercel_list_env_keys',
    description: 'List the env var KEYS configured on a Vercel project. Values are write-only and never returned by Vercel.',
    inputSchema: {
      type: 'object',
      properties: { projectId: { type: 'string', description: 'Vercel project ID.' } },
      required: ['projectId'],
    },
  },
  {
    name: 'vercel_set_env_vars',
    description:
      'Bulk-set env vars on a Vercel project. Existing values for matching keys are overwritten. Max 100 keys per call.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Vercel project ID.' },
        envVars: {
          type: 'object',
          description: 'Key/value map of env vars to set.',
          additionalProperties: { type: 'string' },
        },
        targets: {
          type: 'array',
          description: 'Deployment targets the vars apply to (default: all three).',
          items: { type: 'string', enum: ['production', 'preview', 'development'] },
        },
      },
      required: ['projectId', 'envVars'],
    },
  },
  {
    name: 'vercel_delete_env_var',
    description: 'Delete a single env var from a Vercel project, by its Vercel env var ID.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Vercel project ID.' },
        envVarId: { type: 'string', description: 'Vercel env var ID (from vercel_list_env_keys).' },
      },
      required: ['projectId', 'envVarId'],
    },
  },
  {
    name: 'vercel_trigger_deploy',
    description: 'Trigger a new Vercel deployment for a project from a given git ref (default "main").',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Vercel project ID.' },
        ref: { type: 'string', description: 'Git ref to deploy from (default "main").' },
      },
      required: ['projectId'],
    },
  },
  {
    name: 'vercel_list_deployments',
    description: 'List recent Vercel deployments for a project (state, URL, target, timestamps).',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Vercel project ID.' },
        limit: { type: 'number', description: 'Max results (default 20, max 100).' },
      },
      required: ['projectId'],
    },
  },
  {
    name: 'vercel_list_domains',
    description: 'List custom domains attached to a Vercel project, including SSL verification status.',
    inputSchema: {
      type: 'object',
      properties: { projectId: { type: 'string', description: 'Vercel project ID.' } },
      required: ['projectId'],
    },
  },
  {
    name: 'vercel_add_domain',
    description: 'Add a custom domain to a Vercel project. Vercel will return verification instructions if DNS is not yet configured.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Vercel project ID.' },
        domain: { type: 'string', description: 'Domain name (e.g. "app.example.com").' },
      },
      required: ['projectId', 'domain'],
    },
  },
  {
    name: 'vercel_remove_domain',
    description: 'Remove a custom domain from a Vercel project.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Vercel project ID.' },
        domain: { type: 'string', description: 'Domain name to remove.' },
      },
      required: ['projectId', 'domain'],
    },
  },
  {
    name: 'vercel_evict_cache',
    description: 'Evict the in-process AW3 cache of Vercel projects for this org, forcing a fresh fetch from Vercel.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];
