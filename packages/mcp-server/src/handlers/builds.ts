import type { ToolHandler, Args, HandlerMap, RequiredArgsMap } from './types.js';

// ── Builds & CI/CD ────────────────────────────────────────────────────────

export const handlers: HandlerMap = {

  list_builds: ({ api }, a) =>
    api.get('/builds', { serviceId: a.serviceId, status: a.status, limit: a.limit }),

  get_build: ({ api }, a) =>
    api.get(`/builds/${a.buildId}`),

  trigger_build: ({ api }, a) =>
    api.post('/builds', { serviceId: a.serviceId, branch: a.branch, commitSha: a.commitSha }),

  // Pipelines are served by the pipeline builder (/pipeline-builder/*).
  list_pipelines: ({ api }) =>
    api.get('/pipeline-builder'),

  get_pipeline: ({ api }, a) =>
    api.get(`/pipeline-builder/${a.pipelineId}`),

  run_pipeline: ({ api }, a) =>
    api.post(`/pipeline-builder/${a.pipelineId}/run`, {}),

  get_pipeline_run: ({ api }, a) =>
    api.get(`/pipeline-builder/${a.pipelineId}/runs/${a.runId}`),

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
