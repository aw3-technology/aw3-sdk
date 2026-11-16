/**
 * MCP tool call handlers — maps tool names to AW3 API calls.
 *
 * Uses the typed SDK for resources it covers (services, deployments, traffic,
 * costs, secrets, providers) and the lightweight AW3Api client for everything else.
 */

import type { AW3Client } from '@aw3/sdk';
import type { AW3Api } from '../api.js';
import type { Args, HandlerMap, RequiredArgsMap } from './types.js';

import { handlers as coreHandlers, requiredArgs as coreRequired } from './core.js';
import { handlers as deploymentsHandlers, requiredArgs as deploymentsRequired } from './deployments.js';
import { handlers as buildsHandlers, requiredArgs as buildsRequired } from './builds.js';
import { handlers as monitoringHandlers, requiredArgs as monitoringRequired } from './monitoring.js';
import { handlers as costsHandlers, requiredArgs as costsRequired } from './costs.js';
import { handlers as securityHandlers, requiredArgs as securityRequired } from './security.js';
import { handlers as infrastructureHandlers, requiredArgs as infrastructureRequired } from './infrastructure.js';
import { handlers as platformHandlers, requiredArgs as platformRequired } from './platform.js';
import { handlers as llmHandlers, requiredArgs as llmRequired } from './llm.js';
import { handlers as cicdHandlers, requiredArgs as cicdRequired } from './cicd.js';
import { handlers as advSecurityHandlers, requiredArgs as advSecurityRequired } from './advanced-security.js';
import { handlers as obsExtHandlers, requiredArgs as obsExtRequired } from './observability-ext.js';
import { handlers as infraExtHandlers, requiredArgs as infraExtRequired } from './infrastructure-ext.js';
import { handlers as supabaseHandlers, requiredArgs as supabaseRequired } from './supabase.js';
import { handlers as vercelHandlers, requiredArgs as vercelRequired } from './vercel.js';
import { handlers as finopsHandlers, requiredArgs as finopsRequired } from './finops.js';
import { handlers as storageHandlers, requiredArgs as storageRequired } from './storage.js';

const handlers: HandlerMap = {
  ...coreHandlers,
  ...deploymentsHandlers,
  ...buildsHandlers,
  ...monitoringHandlers,
  ...costsHandlers,
  ...securityHandlers,
  ...infrastructureHandlers,
  ...platformHandlers,
  ...llmHandlers,
  ...cicdHandlers,
  ...advSecurityHandlers,
  ...obsExtHandlers,
  ...infraExtHandlers,
  ...supabaseHandlers,
  ...vercelHandlers,
  ...finopsHandlers,
  ...storageHandlers,
};

const requiredArgs: RequiredArgsMap = {
  ...coreRequired,
  ...deploymentsRequired,
  ...buildsRequired,
  ...monitoringRequired,
  ...costsRequired,
  ...securityRequired,
  ...infrastructureRequired,
  ...platformRequired,
  ...llmRequired,
  ...cicdRequired,
  ...advSecurityRequired,
  ...obsExtRequired,
  ...infraExtRequired,
  ...supabaseRequired,
  ...vercelRequired,
  ...finopsRequired,
  ...storageRequired,
};

export async function callTool(
  sdk: AW3Client,
  api: AW3Api,
  name: string,
  args: Args,
): Promise<unknown> {
  const handler = handlers[name];
  if (!handler) throw new Error(`Unknown tool: ${name}`);

  const required = requiredArgs[name];
  if (required) {
    const missing = required.filter(k => args[k] == null);
    if (missing.length > 0) {
      throw new Error(`Missing required argument(s): ${missing.join(', ')}`);
    }
  }

  return handler({ sdk, api }, args);
}
