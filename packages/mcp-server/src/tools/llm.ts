import type { Tool } from '@modelcontextprotocol/sdk/types.js';

// ── LLM Hosting ──────────────────────────────────────────────────────────────

export const llmHostingTools: Tool[] = [
  {
    name: 'list_llm_deployments',
    description: 'List deployed LLM model endpoints with status, GPU allocation, and metrics.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_llm_deployment',
    description: 'Get details of a specific LLM deployment including config, status, and resource usage.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'LLM deployment ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'deploy_llm_model',
    description: 'Deploy an LLM model endpoint. Specify the model, runtime template, GPU SKU, and replica count.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Deployment name.' },
        modelId: { type: 'string', description: 'Model identifier (e.g. meta-llama/Llama-3-8B).' },
        template: { type: 'string', description: 'Runtime template (vllm, ollama, llamacpp, tgi, triton).' },
        gpuSku: { type: 'string', description: 'GPU SKU ID.' },
        replicas: { type: 'number', description: 'Number of replicas.' },
        provider: { type: 'string', description: 'Cloud provider (coreweave, runpod, modal, aws, gcp, azure).' },
      },
      required: ['name', 'modelId', 'template'],
    },
  },
  {
    name: 'update_llm_deployment',
    description: 'Update an LLM deployment configuration (replicas, GPU, template settings).',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'LLM deployment ID.' },
        replicas: { type: 'number', description: 'New replica count.' },
        gpuSku: { type: 'string', description: 'New GPU SKU.' },
      },
      required: ['id'],
    },
  },
  {
    name: 'delete_llm_deployment',
    description: 'Tear down an LLM deployment and release GPU resources.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'LLM deployment ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'scale_llm_deployment',
    description: 'Scale an LLM deployment up or down (replica count or GPU count).',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'LLM deployment ID.' },
        replicas: { type: 'number', description: 'Target replica count.' },
      },
      required: ['id', 'replicas'],
    },
  },
  {
    name: 'restart_llm_deployment',
    description: 'Restart an LLM deployment serving container.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'LLM deployment ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'get_llm_deployment_metrics',
    description: 'Get GPU utilization, latency, throughput, and token metrics for an LLM deployment.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'LLM deployment ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'list_llm_templates',
    description: 'List supported LLM runtime templates (vllm, ollama, tgi, etc.) with configuration options.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_gpu_skus',
    description: 'List available GPU SKUs across providers with pricing and VRAM specs.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'schedule_gpu',
    description: 'Get VRAM-aware GPU provider recommendation for a model. Returns scored suggestions by cost and fit.',
    inputSchema: {
      type: 'object',
      properties: {
        modelId: { type: 'string', description: 'Model identifier.' },
        quantization: { type: 'string', description: 'Quantization level (fp16, int8, int4).' },
      },
      required: ['modelId'],
    },
  },
];

// ── Model Registry ───────────────────────────────────────────────────────────

export const modelRegistryTools: Tool[] = [
  {
    name: 'search_hf_models',
    description: 'Search Hugging Face model hub. Returns model cards with VRAM estimates.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query.' },
        limit: { type: 'number', description: 'Max results (default 20).' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_hf_model',
    description: 'Get Hugging Face model details including VRAM estimate and config.',
    inputSchema: {
      type: 'object',
      properties: { modelId: { type: 'string', description: 'HF model ID (e.g. meta-llama/Llama-3-8B).' } },
      required: ['modelId'],
    },
  },
  {
    name: 'import_model_to_catalog',
    description: 'Import a model from Hugging Face into the org catalog.',
    inputSchema: {
      type: 'object',
      properties: {
        modelId: { type: 'string', description: 'HF model ID to import.' },
        name: { type: 'string', description: 'Display name in catalog.' },
      },
      required: ['modelId'],
    },
  },
  {
    name: 'list_model_catalog',
    description: 'List models in the org catalog.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'delete_catalog_model',
    description: 'Remove a model from the org catalog.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Catalog model ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'list_wandb_runs',
    description: 'List Weights & Biases training runs (requires AW3_WANDB_API_KEY).',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_wandb_artifacts',
    description: 'List Weights & Biases model artifacts.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

// ── Inference Endpoints ──────────────────────────────────────────────────────

export const inferenceTools: Tool[] = [
  {
    name: 'list_inference_endpoints',
    description: 'List inference endpoints with status, model, and traffic config.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_inference_endpoint',
    description: 'Get inference endpoint details.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Endpoint ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'create_inference_endpoint',
    description: 'Create a new inference endpoint.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Endpoint name.' },
        modelId: { type: 'string', description: 'Model to serve.' },
        provider: { type: 'string', description: 'Cloud provider.' },
      },
      required: ['name', 'modelId'],
    },
  },
  {
    name: 'delete_inference_endpoint',
    description: 'Delete an inference endpoint.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Endpoint ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'test_inference_endpoint',
    description: 'Send a test prompt to an inference endpoint and get the response.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Endpoint ID.' },
        prompt: { type: 'string', description: 'Test prompt text.' },
      },
      required: ['id', 'prompt'],
    },
  },
  {
    name: 'get_inference_endpoint_metrics',
    description: 'Get latency, throughput, and cost metrics for an inference endpoint.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Endpoint ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'create_ab_test',
    description: 'Create an A/B test between inference endpoints with traffic split.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Test name.' },
        endpointA: { type: 'string', description: 'Endpoint A ID.' },
        endpointB: { type: 'string', description: 'Endpoint B ID.' },
        splitPercent: { type: 'number', description: 'Traffic % to endpoint B (0-100).' },
      },
      required: ['name', 'endpointA', 'endpointB'],
    },
  },
  {
    name: 'list_ab_tests',
    description: 'List A/B tests with statistical results.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'conclude_ab_test',
    description: 'Conclude an A/B test and promote the winner.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'A/B test ID.' } },
      required: ['id'],
    },
  },
];

// ── Batch Inference ──────────────────────────────────────────────────────────

export const batchInferenceTools: Tool[] = [
  {
    name: 'submit_batch_job',
    description: 'Submit a batch inference job with JSONL requests.',
    inputSchema: {
      type: 'object',
      properties: {
        endpointId: { type: 'string', description: 'Inference endpoint ID.' },
        requests: { type: 'array', items: { type: 'object' }, description: 'Array of request objects.' },
      },
      required: ['endpointId', 'requests'],
    },
  },
  {
    name: 'list_batch_jobs',
    description: 'List batch inference jobs with status and progress.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'get_batch_job',
    description: 'Get batch job status including progress percentage.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Batch job ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'get_batch_results',
    description: 'Download batch job results.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Batch job ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'cancel_batch_job',
    description: 'Cancel a running batch inference job.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Batch job ID.' } },
      required: ['id'],
    },
  },
];

// ── GPU Fleet ────────────────────────────────────────────────────────────────

export const gpuFleetTools: Tool[] = [
  {
    name: 'get_gpu_availability',
    description: 'Get GPU availability across all providers or filter by provider.',
    inputSchema: {
      type: 'object',
      properties: {
        provider: { type: 'string', description: 'Filter by provider (optional).' },
      },
      required: [],
    },
  },
  {
    name: 'search_gpus',
    description: 'Search available GPUs with filters (VRAM, price, provider).',
    inputSchema: {
      type: 'object',
      properties: {
        minVram: { type: 'number', description: 'Minimum VRAM in GB.' },
        maxPrice: { type: 'number', description: 'Maximum hourly price in USD.' },
        provider: { type: 'string', description: 'Filter by provider.' },
      },
      required: [],
    },
  },
  {
    name: 'create_spot_bid',
    description: 'Create a spot GPU bid.',
    inputSchema: {
      type: 'object',
      properties: {
        skuId: { type: 'string', description: 'GPU SKU ID.' },
        maxBid: { type: 'number', description: 'Maximum bid price per hour.' },
        count: { type: 'number', description: 'Number of GPUs.' },
      },
      required: ['skuId', 'maxBid'],
    },
  },
  {
    name: 'list_spot_bids',
    description: 'List active spot GPU bids for the org.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'cancel_spot_bid',
    description: 'Cancel a spot GPU bid.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Bid ID.' } },
      required: ['id'],
    },
  },
  {
    name: 'get_spot_price_history',
    description: 'Get spot price history for a GPU SKU.',
    inputSchema: {
      type: 'object',
      properties: { skuId: { type: 'string', description: 'GPU SKU ID.' } },
      required: ['skuId'],
    },
  },
];

// ── LLM Routing & Cost Tracking ──────────────────────────────────────────────

export const llmRoutingTools: Tool[] = [
  {
    name: 'get_llm_cost_tracking',
    description: 'Get cost-per-token tracking config and history for an LLM deployment.',
    inputSchema: {
      type: 'object',
      properties: { deploymentId: { type: 'string', description: 'LLM deployment ID.' } },
      required: ['deploymentId'],
    },
  },
  {
    name: 'get_llm_cost_report',
    description: 'Generate a cost report for an LLM deployment with token usage breakdown.',
    inputSchema: {
      type: 'object',
      properties: { deploymentId: { type: 'string', description: 'LLM deployment ID.' } },
      required: ['deploymentId'],
    },
  },
  {
    name: 'get_llm_quality_summary',
    description: 'Get quality regression detection summary for an LLM deployment.',
    inputSchema: {
      type: 'object',
      properties: { deploymentId: { type: 'string', description: 'LLM deployment ID.' } },
      required: ['deploymentId'],
    },
  },
  {
    name: 'check_llm_quality',
    description: 'Check for quality regressions on an LLM deployment.',
    inputSchema: {
      type: 'object',
      properties: { deploymentId: { type: 'string', description: 'LLM deployment ID.' } },
      required: ['deploymentId'],
    },
  },
  {
    name: 'get_llm_routing_config',
    description: 'Get multi-model routing configuration.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'set_llm_routing_config',
    description: 'Set multi-model routing configuration (strategy, model weights, fallback rules).',
    inputSchema: {
      type: 'object',
      properties: {
        strategy: { type: 'string', description: 'Routing strategy (round-robin, cost-optimized, latency-optimized, quality-weighted).' },
        models: { type: 'array', items: { type: 'object' }, description: 'Model configs with weights.' },
      },
      required: ['strategy'],
    },
  },
  {
    name: 'get_llm_routing_stats',
    description: 'Get routing decision statistics and model performance comparison.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];
