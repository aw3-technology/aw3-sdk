/**
 * MCP tool definitions for the AW3 server.
 * Split into category modules — re-exported here as a single TOOLS array.
 */

import type { Tool } from '@modelcontextprotocol/sdk/types.js';

import { coreTools } from './core.js';
import { deploymentTools, promotionTools, canaryTools, deployHookTools, bulkTools } from './deploy.js';
import { trafficTools, domainTools, multiRegionTools, networkTools } from './traffic.js';
import { buildTools } from './build.js';
import { monitoringTools, customMetricTools, oncallTools, profilingTools } from './observe.js';
import { costTools, costOptimizerTools, revenueTools } from './cost.js';
import { secretTools, complianceTools, accessTools, soc2Tools, falcyonTools } from './security.js';
import { platformTools, serviceCatalogTools, templateTools, targetPolicyTools, slaAddonTools, databaseTools } from './platform.js';
import { aiTools, codeReviewTools } from './ai.js';
import { integrationTools, providerTools, featureFlagTools, gitopsTools } from './integrations.js';
import { llmHostingTools, modelRegistryTools, inferenceTools, batchInferenceTools, gpuFleetTools, llmRoutingTools } from './llm.js';
import { pipelineTriggerTools, buildCacheTools, previewEnvTools, terraformTools, workflowTools, shadowDeployTools, deploymentLockTools } from './cicd.js';
import { runtimeSecurityTools, fipsTools, byokTools, cosignTools, threatDetectionTools, wafTools, zeroTrustTools, supplyChainTools } from './advanced-security.js';
import { traceTools, chaosTools, loadTestTools, statusPageTools, observabilityIntegrationTools, benchmarkTools, logSearchTools } from './observability-ext.js';
import { vmTools, disasterRecoveryTools, carbonTools, egressTools, customDashboardTools, runbookTools, eventBusTools, teamsIntegrationTools } from './infrastructure-ext.js';
import { supabaseConnectionTools, supabaseSchemaTools, supabaseFunctionTools, supabaseStorageTools } from './supabase.js';
import { vercelTools } from './vercel.js';
import { objectStorageTools } from './storage.js';
import { finopsTools } from './finops.js';

export const TOOLS: Tool[] = [
  // ── Core ──────────────────────────────────────────────────────────────
  ...coreTools,
  ...deploymentTools,
  ...trafficTools,
  ...buildTools,
  ...monitoringTools,
  ...costTools,
  ...secretTools,
  ...providerTools,
  ...domainTools,
  ...featureFlagTools,
  ...gitopsTools,
  ...complianceTools,
  ...aiTools,
  ...integrationTools,
  ...templateTools,
  ...platformTools,
  ...bulkTools,
  ...accessTools,
  ...promotionTools,
  ...canaryTools,
  ...deployHookTools,
  ...costOptimizerTools,
  ...databaseTools,
  ...multiRegionTools,
  ...serviceCatalogTools,
  ...customMetricTools,
  ...oncallTools,
  ...targetPolicyTools,
  ...slaAddonTools,
  ...codeReviewTools,
  ...networkTools,
  ...soc2Tools,
  ...falcyonTools,
  ...profilingTools,
  ...revenueTools,
  // ── LLM / AI Hosting ─────────────────────────────────────────────────
  ...llmHostingTools,
  ...modelRegistryTools,
  ...inferenceTools,
  ...batchInferenceTools,
  ...gpuFleetTools,
  ...llmRoutingTools,
  // ── CI/CD Extensions ─────────────────────────────────────────────────
  ...pipelineTriggerTools,
  ...buildCacheTools,
  ...previewEnvTools,
  ...terraformTools,
  ...workflowTools,
  ...shadowDeployTools,
  ...deploymentLockTools,
  // ── Advanced Security ────────────────────────────────────────────────
  ...runtimeSecurityTools,
  ...fipsTools,
  ...byokTools,
  ...cosignTools,
  ...threatDetectionTools,
  ...wafTools,
  ...zeroTrustTools,
  ...supplyChainTools,
  // ── Observability Extensions ─────────────────────────────────────────
  ...traceTools,
  ...chaosTools,
  ...loadTestTools,
  ...statusPageTools,
  ...observabilityIntegrationTools,
  ...benchmarkTools,
  ...logSearchTools,
  // ── Infrastructure Extensions ────────────────────────────────────────
  ...vmTools,
  ...disasterRecoveryTools,
  ...carbonTools,
  ...egressTools,
  ...customDashboardTools,
  ...runbookTools,
  ...eventBusTools,
  ...teamsIntegrationTools,
  // ── Supabase Integration ───────────────────────────────────────────────
  ...supabaseConnectionTools,
  ...supabaseSchemaTools,
  ...supabaseFunctionTools,
  ...supabaseStorageTools,
  // ── Vercel Cloud (AW3-managed Vercel projects) ─────────────────────────
  ...vercelTools,
  ...finopsTools,
  // ── Object storage (R2, B2, IPFS, …) ───────────────────────────────────
  ...objectStorageTools,
];

// Re-export all category arrays for consumers that need individual groups
export { coreTools } from './core.js';
export { deploymentTools, promotionTools, canaryTools, deployHookTools, bulkTools } from './deploy.js';
export { trafficTools, domainTools, multiRegionTools, networkTools } from './traffic.js';
export { buildTools } from './build.js';
export { monitoringTools, customMetricTools, oncallTools, profilingTools } from './observe.js';
export { costTools, costOptimizerTools, revenueTools } from './cost.js';
export { secretTools, complianceTools, accessTools, soc2Tools } from './security.js';
export { platformTools, serviceCatalogTools, templateTools, targetPolicyTools, slaAddonTools, databaseTools } from './platform.js';
export { aiTools, codeReviewTools } from './ai.js';
export { integrationTools, providerTools, featureFlagTools, gitopsTools } from './integrations.js';
export { llmHostingTools, modelRegistryTools, inferenceTools, batchInferenceTools, gpuFleetTools, llmRoutingTools } from './llm.js';
export { pipelineTriggerTools, buildCacheTools, previewEnvTools, terraformTools, workflowTools, shadowDeployTools, deploymentLockTools } from './cicd.js';
export { runtimeSecurityTools, fipsTools, byokTools, cosignTools, threatDetectionTools, wafTools, zeroTrustTools, supplyChainTools } from './advanced-security.js';
export { traceTools, chaosTools, loadTestTools, statusPageTools, observabilityIntegrationTools, benchmarkTools, logSearchTools } from './observability-ext.js';
export { vmTools, disasterRecoveryTools, carbonTools, egressTools, customDashboardTools, runbookTools, eventBusTools, teamsIntegrationTools } from './infrastructure-ext.js';
export { supabaseConnectionTools, supabaseSchemaTools, supabaseFunctionTools, supabaseStorageTools } from './supabase.js';
export { vercelTools } from './vercel.js';
export { finopsTools } from './finops.js';
export { objectStorageTools } from './storage.js';
