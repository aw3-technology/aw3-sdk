import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export const buildTools: Tool[] = [
  {
    name: 'list_builds',
    description: 'List recent builds with status, duration, and commit info.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Filter by service ID (optional).' },
        status: { type: 'string', enum: ['pending', 'building', 'success', 'failed', 'cancelled'], description: 'Filter by status.' },
        limit: { type: 'number', description: 'Max results (default 20).' },
      },
      required: [],
    },
  },
  {
    name: 'get_build',
    description: 'Get detailed information about a specific build including logs.',
    inputSchema: {
      type: 'object',
      properties: {
        buildId: { type: 'string', description: 'Build ID.' },
      },
      required: ['buildId'],
    },
  },
  {
    name: 'trigger_build',
    description: 'Trigger a new build for a service.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceId: { type: 'string', description: 'Service ID.' },
        branch: { type: 'string', description: 'Branch to build (optional).' },
        commitSha: { type: 'string', description: 'Specific commit to build (optional).' },
      },
      required: ['serviceId'],
    },
  },
  {
    name: 'list_pipelines',
    description: 'List CI/CD pipelines with their stages and status.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Filter by project ID (optional).' },
        limit: { type: 'number', description: 'Max results.' },
      },
      required: [],
    },
  },
  {
    name: 'get_pipeline',
    description: 'Get a pipeline definition including stages, steps, and triggers.',
    inputSchema: {
      type: 'object',
      properties: {
        pipelineId: { type: 'string', description: 'Pipeline ID.' },
      },
      required: ['pipelineId'],
    },
  },
  {
    name: 'run_pipeline',
    description: 'Trigger a pipeline run.',
    inputSchema: {
      type: 'object',
      properties: {
        pipelineId: { type: 'string', description: 'Pipeline ID to run.' },
        variables: { type: 'object', description: 'Override variables for this run (optional).', additionalProperties: { type: 'string' } },
      },
      required: ['pipelineId'],
    },
  },
  {
    name: 'get_pipeline_run',
    description: 'Get status and logs for a specific pipeline run.',
    inputSchema: {
      type: 'object',
      properties: {
        pipelineId: { type: 'string', description: 'Pipeline ID.' },
        runId: { type: 'string', description: 'Run ID.' },
      },
      required: ['pipelineId', 'runId'],
    },
  },
  {
    name: 'list_registries',
    description: 'List configured container registries.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
];
