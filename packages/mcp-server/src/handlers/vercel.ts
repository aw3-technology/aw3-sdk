import type { HandlerMap, RequiredArgsMap } from './types.js';

/**
 * MCP handlers for Vercel Cloud projects (AW3-hosted, or the org's own Vercel account).
 * Each handler maps to a /vercel-cloud/* REST endpoint on the AW3 API.
 */
export const handlers: HandlerMap = {

  vercel_status: ({ api }) => api.get('/vercel-cloud/status'),

  vercel_connect_own_token: ({ api }, a) =>
    api.put('/vercel-cloud/byok', {
      token: a.token,
      teamId: a.teamId,
      displayName: a.displayName,
    }),

  vercel_disconnect_own_token: ({ api }) => api.delete('/vercel-cloud/byok'),

  vercel_check_quota: ({ api }) => api.get('/vercel-cloud/quota'),

  vercel_list_projects: ({ api }) => api.get('/vercel-cloud/apps'),

  vercel_get_project: ({ api }, a) =>
    api.get(`/vercel-cloud/apps/${a.projectId}`),

  vercel_create_project: ({ api }, a) =>
    api.post('/vercel-cloud/apps', {
      appName: a.appName,
      framework: a.framework,
      buildCommand: a.buildCommand,
      outputDirectory: a.outputDirectory,
      installCommand: a.installCommand,
      rootDirectory: a.rootDirectory,
    }),

  vercel_delete_project: ({ api }, a) =>
    api.delete(`/vercel-cloud/apps/${a.projectId}`),

  vercel_list_env_keys: ({ api }, a) =>
    api.get(`/vercel-cloud/apps/${a.projectId}/env/keys`),

  vercel_set_env_vars: ({ api }, a) =>
    api.put(`/vercel-cloud/apps/${a.projectId}/env`, {
      envVars: a.envVars,
      targets: a.targets,
    }),

  vercel_delete_env_var: ({ api }, a) =>
    api.delete(`/vercel-cloud/apps/${a.projectId}/env/${a.envVarId}`),

  vercel_trigger_deploy: ({ api }, a) =>
    api.post(`/vercel-cloud/apps/${a.projectId}/deploy`, { ref: a.ref ?? 'main' }),

  vercel_list_deployments: ({ api }, a) =>
    api.get(`/vercel-cloud/apps/${a.projectId}/deployments`, { limit: a.limit }),

  vercel_list_domains: ({ api }, a) =>
    api.get(`/vercel-cloud/apps/${a.projectId}/domains`),

  vercel_add_domain: ({ api }, a) =>
    api.post(`/vercel-cloud/apps/${a.projectId}/domains`, { domain: a.domain }),

  vercel_remove_domain: ({ api }, a) =>
    api.delete(`/vercel-cloud/apps/${a.projectId}/domains/${a.domain}`),

  vercel_evict_cache: ({ api }) => api.delete('/vercel-cloud/cache'),
};

export const requiredArgs: RequiredArgsMap = {
  vercel_connect_own_token: ['token'],
  vercel_get_project: ['projectId'],
  vercel_create_project: ['appName'],
  vercel_delete_project: ['projectId'],
  vercel_list_env_keys: ['projectId'],
  vercel_set_env_vars: ['projectId', 'envVars'],
  vercel_delete_env_var: ['projectId', 'envVarId'],
  vercel_trigger_deploy: ['projectId'],
  vercel_list_deployments: ['projectId'],
  vercel_list_domains: ['projectId'],
  vercel_add_domain: ['projectId', 'domain'],
  vercel_remove_domain: ['projectId', 'domain'],
};
