import type { ToolHandler, Args, HandlerMap, RequiredArgsMap } from './types.js';

// ── Builds & CI/CD ────────────────────────────────────────────────────────

export const handlers: HandlerMap = {

  list_builds: ({ api }, a) =>
    api.get('/builds', { serviceId: a.serviceId, status: a.status, limit: a.limit }),

  get_build: ({ api }, a) =>
    api.get(`/builds/${a.buildId}`),

  trigger_build: ({ api }, a) =>
    api.post('/builds', { serviceId: a.serviceId, branch: a.branch, commitSha: a.commitSha }),

  list_pipelines: ({ api }, a) =>
    api.get('/pipelines', { projectId: a.projectId, limit: a.limit }),

  get_pipeline: ({ api }, a) =>
    api.get(`/pipelines/${a.pipelineId}`),

  run_pipeline: ({ api }, a) =>
    api.post(`/pipelines/${a.pipelineId}/run`, { variables: a.variables }),

  get_pipeline_run: ({ api }, a) =>
    api.get(`/pipelines/${a.pipelineId}/runs/${a.runId}`),

  list_registries: ({ api }) =>
    api.get('/registries'),
};

export const requiredArgs: RequiredArgsMap = {
  get_build: ['buildId'],
  trigger_build: ['serviceId'],
  get_pipeline: ['pipelineId'],
  run_pipeline: ['pipelineId'],
  get_pipeline_run: ['pipelineId', 'runId'],
};
