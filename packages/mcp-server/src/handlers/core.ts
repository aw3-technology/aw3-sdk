import type { ToolHandler, Args, HandlerMap, RequiredArgsMap } from './types.js';

// ── Core ──────────────────────────────────────────────────────────────────

export const handlers: HandlerMap = {

  list_orgs: ({ sdk }) => sdk.services.listOrgs(),

  list_projects: ({ sdk }, a) =>
    sdk.services.listProjects({ orgId: a.orgId as string, limit: a.limit as number }),

  create_project: ({ sdk }, a) =>
    sdk.services.createProject({
      orgId: a.orgId as string,
      name: a.name as string,
      description: a.description as string | undefined,
      repoUrl: a.repoUrl as string | undefined,
    }),

  list_environments: ({ sdk }, a) =>
    sdk.services.listEnvironments(a.projectId as string),

  create_environment: ({ api }, a) =>
    api.post('/environments', {
      projectId: a.projectId,
      name: a.name,
      isProduction: a.type === 'production',
      isEphemeral: a.type === 'preview',
    }),

  list_services: ({ sdk }, a) =>
    sdk.services.list(a.environmentId as string | undefined),

  get_service: ({ sdk }, a) =>
    sdk.services.get(a.serviceId as string),

  create_service: ({ api }, a) =>
    api.post('/services', {
      environmentId: a.environmentId,
      name: a.name,
      // Required by the API; without it every call was refused with a 400.
      runtimeProfile: a.runtimeProfile ?? 'container',
      repoUrl: a.repoUrl,
      rootDirectory: a.rootDirectory,
      buildCommand: a.buildCommand,
      startCommand: a.startCommand,
    }),

  // ── Domains ───────────────────────────────────────────────────────────────

  list_domains: ({ sdk }) =>
    sdk.services.listDomains(),

  add_domain: ({ sdk }, a) =>
    sdk.services.createDomain({ hostname: a.domain as string, serviceId: a.serviceId as string }),

  remove_domain: ({ sdk }, a) =>
    sdk.services.deleteDomain(a.domainId as string),
};

export const requiredArgs: RequiredArgsMap = {
  // Core
  create_project: ['orgId', 'name'],
  list_environments: ['projectId'],
  create_environment: ['projectId', 'name'],
  get_service: ['serviceId'],
  create_service: ['environmentId', 'name'],
  // Domains
  add_domain: ['domain', 'serviceId'],
  remove_domain: ['domainId'],
};
