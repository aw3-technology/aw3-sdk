import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const coreTools: Tool[] = [
  {
    name: 'list_orgs',
    description: 'List all organizations the API token has access to.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_projects',
    description: 'List all projects within an organization.',
    inputSchema: {
      type: 'object',
      properties: {
        orgId: { type: 'string', description: 'Organization ID.' },
        limit: { type: 'number', description: 'Max results (default 20).' },
      },
      required: [],
    },
  },
  {
    name: 'create_project',
    description: 'Create a new project in an organization.',
    inputSchema: {
      type: 'object',
      properties: {
        orgId: { type: 'string', description: 'Organization ID.' },
        name: { type: 'string', description: 'Project name.' },
        description: { type: 'string', description: 'Optional description.' },
        repoUrl: { type: 'string', description: 'Git repository URL (optional).' },
      },
      required: ['orgId', 'name'],
    },
  },
  {
    name: 'list_environments',
    description: 'List all environments (production, staging, preview, etc.) within a project.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID.' },
      },
      required: ['projectId'],
    },
  },
  {
    name: 'create_environment',
    description: 'Create a new environment in a project.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID.' },
        name: { type: 'string', description: 'Environment name (e.g. "staging", "production").' },
        type: { type: 'string', enum: ['development', 'staging', 'production', 'preview'], description: 'Environment type. "production" turns on production safeguards; "preview" marks it as temporary.' },
      },
      required: ['projectId', 'name'],
    },
  },
  {
    name: 'list_services',
    description: 'List all services, optionally filtered by environment.',
    inputSchema: {
      type: 'object',
      properties: {
        environmentId: { type: 'string', description: 'Filter by environment ID.' },
      },
      required: [],
    },
  },
  {
    name: 'get_service',
    description: 'Get detailed information about a single service.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
      },
      required: ['serviceId'],
    },
  },
  {
    name: 'create_service',
    description: 'Create a new service in an environment. Add where it deploys with create_target before deploying it.',
    inputSchema: {
      type: 'object',
      properties: {
        environmentId: { type: 'string', description: 'Environment ID.' },
        name: { type: 'string', description: 'Service name.' },
        runtimeProfile: { type: 'string', enum: ['edge', 'serverless', 'container', 'vm'], description: 'How the service runs (default "container").' },
        repoUrl: { type: 'string', description: 'Git repository URL.' },
        rootDirectory: { type: 'string', description: 'Directory of the service in the repository (default ".").' },
        buildCommand: { type: 'string', description: 'Build command.' },
        startCommand: { type: 'string', description: 'Start command.' },
      },
      required: ['environmentId', 'name'],
    },
  },
];
