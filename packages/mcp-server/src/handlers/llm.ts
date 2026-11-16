import type { HandlerMap, RequiredArgsMap } from './types.js';

export const handlers: HandlerMap = {

  // ── LLM Hosting ──────────────────────────────────────────────────────────

  list_llm_deployments: ({ api }) =>
    api.get('/llm/deployments'),

  get_llm_deployment: ({ api }, a) =>
    api.get(`/llm/deployments/${a.id}`),

  deploy_llm_model: ({ api }, a) =>
    api.post('/llm/deployments', {
      name: a.name, modelId: a.modelId, template: a.template,
      gpuSku: a.gpuSku, replicas: a.replicas, provider: a.provider,
    }),

  update_llm_deployment: ({ api }, a) =>
    api.put(`/llm/deployments/${a.id}`, { replicas: a.replicas, gpuSku: a.gpuSku }),

  delete_llm_deployment: ({ api }, a) =>
    api.delete(`/llm/deployments/${a.id}`),

  scale_llm_deployment: ({ api }, a) =>
    api.post(`/llm/deployments/${a.id}/scale`, { replicas: a.replicas }),

  restart_llm_deployment: ({ api }, a) =>
    api.post(`/llm/deployments/${a.id}/restart`),

  get_llm_deployment_metrics: ({ api }, a) =>
    api.get(`/llm/deployments/${a.id}/metrics`),

  list_llm_templates: ({ api }) =>
    api.get('/llm/templates'),

  list_gpu_skus: ({ api }) =>
    api.get('/llm/gpu-skus'),

  schedule_gpu: ({ api }, a) =>
    api.post('/llm/schedule', { modelId: a.modelId, quantization: a.quantization }),

  // ── Model Registry ─────────────────────────────────────────────────────

  search_hf_models: ({ api }, a) =>
    api.get('/model-registry/search', { query: a.query, limit: a.limit }),

  get_hf_model: ({ api }, a) =>
    api.get(`/model-registry/hf/${a.modelId}`),

  import_model_to_catalog: ({ api }, a) =>
    api.post('/model-registry/import', { modelId: a.modelId, name: a.name }),

  list_model_catalog: ({ api }) =>
    api.get('/model-registry/catalog'),

  delete_catalog_model: ({ api }, a) =>
    api.delete(`/model-registry/catalog/${a.id}`),

  list_wandb_runs: ({ api }) =>
    api.get('/model-registry/wandb/runs'),

  list_wandb_artifacts: ({ api }) =>
    api.get('/model-registry/wandb/artifacts'),

  // ── Inference Endpoints ────────────────────────────────────────────────

  list_inference_endpoints: ({ api }) =>
    api.get('/inference/endpoints'),

  get_inference_endpoint: ({ api }, a) =>
    api.get(`/inference/endpoints/${a.id}`),

  create_inference_endpoint: ({ api }, a) =>
    api.post('/inference/endpoints', { name: a.name, modelId: a.modelId, provider: a.provider }),

  delete_inference_endpoint: ({ api }, a) =>
    api.delete(`/inference/endpoints/${a.id}`),

  test_inference_endpoint: ({ api }, a) =>
    api.post(`/inference/endpoints/${a.id}/test`, { prompt: a.prompt }),

  get_inference_endpoint_metrics: ({ api }, a) =>
    api.get(`/inference/endpoints/${a.id}/metrics`),

  create_ab_test: ({ api }, a) =>
    api.post('/inference/ab-tests', {
      name: a.name, endpointA: a.endpointA, endpointB: a.endpointB, splitPercent: a.splitPercent,
    }),

  list_ab_tests: ({ api }) =>
    api.get('/inference/ab-tests'),

  conclude_ab_test: ({ api }, a) =>
    api.post(`/inference/ab-tests/${a.id}/conclude`),

  // ── Batch Inference ────────────────────────────────────────────────────

  submit_batch_job: ({ api }, a) =>
    api.post('/inference/batch', { endpointId: a.endpointId, requests: a.requests }),

  list_batch_jobs: ({ api }) =>
    api.get('/inference/batch'),

  get_batch_job: ({ api }, a) =>
    api.get(`/inference/batch/${a.id}`),

  get_batch_results: ({ api }, a) =>
    api.get(`/inference/batch/${a.id}/results`),

  cancel_batch_job: ({ api }, a) =>
    api.delete(`/inference/batch/${a.id}`),

  // ── GPU Fleet ──────────────────────────────────────────────────────────

  get_gpu_availability: ({ api }, a) =>
    api.get('/gpu/availability', { provider: a.provider }),

  search_gpus: ({ api }, a) =>
    api.get('/gpu/availability/search', { minVram: a.minVram, maxPrice: a.maxPrice, provider: a.provider }),

  create_spot_bid: ({ api }, a) =>
    api.post('/gpu/spot/bids', { skuId: a.skuId, maxBid: a.maxBid, count: a.count }),

  list_spot_bids: ({ api }) =>
    api.get('/gpu/spot/bids'),

  cancel_spot_bid: ({ api }, a) =>
    api.delete(`/gpu/spot/bids/${a.id}`),

  get_spot_price_history: ({ api }, a) =>
    api.get(`/gpu/spot/prices/${a.skuId}`),

  // ── LLM Routing & Cost Tracking ────────────────────────────────────────

  get_llm_cost_tracking: ({ api }, a) =>
    api.get(`/llm/cost-tracking/${a.deploymentId}`),

  get_llm_cost_report: ({ api }, a) =>
    api.get(`/llm/cost-tracking/${a.deploymentId}/report`),

  get_llm_quality_summary: ({ api }, a) =>
    api.get(`/llm/quality/${a.deploymentId}/summary`),

  check_llm_quality: ({ api }, a) =>
    api.post(`/llm/quality/${a.deploymentId}/check`),

  get_llm_routing_config: ({ api }) =>
    api.get('/llm/routing'),

  set_llm_routing_config: ({ api }, a) =>
    api.put('/llm/routing', { strategy: a.strategy, models: a.models }),

  get_llm_routing_stats: ({ api }) =>
    api.get('/llm/routing/stats'),
};

export const requiredArgs: RequiredArgsMap = {
  // LLM Hosting
  get_llm_deployment: ['id'],
  deploy_llm_model: ['name', 'modelId', 'template'],
  update_llm_deployment: ['id'],
  delete_llm_deployment: ['id'],
  scale_llm_deployment: ['id', 'replicas'],
  restart_llm_deployment: ['id'],
  get_llm_deployment_metrics: ['id'],
  schedule_gpu: ['modelId'],
  // Model Registry
  search_hf_models: ['query'],
  get_hf_model: ['modelId'],
  import_model_to_catalog: ['modelId'],
  delete_catalog_model: ['id'],
  // Inference
  get_inference_endpoint: ['id'],
  create_inference_endpoint: ['name', 'modelId'],
  delete_inference_endpoint: ['id'],
  test_inference_endpoint: ['id', 'prompt'],
  get_inference_endpoint_metrics: ['id'],
  create_ab_test: ['name', 'endpointA', 'endpointB'],
  conclude_ab_test: ['id'],
  // Batch
  submit_batch_job: ['endpointId', 'requests'],
  get_batch_job: ['id'],
  get_batch_results: ['id'],
  cancel_batch_job: ['id'],
  // GPU Fleet
  create_spot_bid: ['skuId', 'maxBid'],
  cancel_spot_bid: ['id'],
  get_spot_price_history: ['skuId'],
  // LLM Routing
  get_llm_cost_tracking: ['deploymentId'],
  get_llm_cost_report: ['deploymentId'],
  get_llm_quality_summary: ['deploymentId'],
  check_llm_quality: ['deploymentId'],
  set_llm_routing_config: ['strategy'],
};
