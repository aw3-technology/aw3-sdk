import type { Tool } from '@modelcontextprotocol/sdk/types.js';

/**
 * MCP tool definitions for Vercel Cloud projects: hosted by AW3 in its shared Vercel account,
 * or in the org's own Vercel account once it connects its own token (vercel_connect_own_token).
 * These map 1:1 onto the /vercel-cloud/* REST routes on the AW3 API.
 */
export const vercelTools: Tool[] = [
  {
    name: 'vercel_status',
    description:
      'Check which Vercel account this org deploys to (mode "aw3_managed" = AW3 hosts it, "byok" = the org\'s own Vercel token), whether it is available right now, and the per-plan project quotas. If available is false, relay the message: it is not a problem with the user\'s permissions, and the user can connect their own Vercel token with vercel_connect_own_token.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'vercel_connect_own_token',
    description:
      'Bring your own Vercel account: connect (or replace) the org\'s own Vercel access token so every vercel_* tool deploys to the org\'s Vercel account instead of AW3\'s shared one, with no AW3 project limit. The token is verified with Vercel before it is stored. Requires the admin role. Create a token at https://vercel.com/account/tokens scoped to the team that should own the projects.',
    inputSchema: {
      type: 'object',
      properties: {
        token: { type: 'string', description: 'Vercel access token.' },
        teamId: { type: 'string', description: 'Vercel team ID (team_...) or slug the projects belong to. Omit for a personal account.' },
        displayName: { type: 'string', description: 'Label for this Vercel account in AW3.' },
      },
      required: ['token'],
    },
  },
  {
    name: 'vercel_disconnect_own_token',
    description:
      'Stop using the org\'s own Vercel token and go back to AW3-managed Vercel hosting. Refused while services still deploy through that Vercel account. Requires the admin role.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'vercel_check_quota',
    description: 'Show how many Vercel Cloud projects this org has vs the plan limit (starter=3, pro=15, enterprise=100). No limit applies when the org uses its own Vercel token.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'vercel_list_projects',
    description:
      'List all Vercel Cloud projects belonging to this org, namespaced as "aw3-{orgSlug}-{appName}" (in AW3\'s shared Vercel account, or the org\'s own when it has connected its own token).',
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
      'Create a new Vercel Cloud project (AW3-hosted, or in the org\'s own Vercel account if it connected one). Idempotent — returns the existing project if one with the same name already exists. The project will be named "aw3-{orgSlug}-{appName}".',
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
