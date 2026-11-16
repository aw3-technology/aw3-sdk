#!/usr/bin/env node
/**
 * @aw3/mcp-server
 *
 * MCP (Model Context Protocol) server for the AW3 multi-cloud deployment
 * control plane.  Exposes 442 tools covering deployments, services, builds,
 * pipelines, monitoring, costs, secrets, feature flags, compliance, AI features,
 * Vercel Cloud, and more — so any MCP-compatible AI client (Claude Desktop,
 * Claude Code, Cursor, etc.) can query and act on your live cloud infrastructure.
 *
 * Transport: stdio (default) — suitable for local clients.
 *
 * Environment variables
 *   AW3_TOKEN    (required) Bearer token from Settings > API Tokens
 *   AW3_BASE_URL (optional) Override API base URL; default https://app.aw3.host/api
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { AW3Client } from '@aw3/sdk';
import { AW3Api } from './api.js';
import { TOOLS } from './tools.js';
import { callTool } from './handlers.js';

// ── Bootstrap ────────────────────────────────────────────────────────────────

const token = process.env.AW3_TOKEN;
if (!token) {
  console.error('[aw3-mcp] AW3_TOKEN environment variable is required');
  process.exit(1);
}

const baseUrl = process.env.AW3_BASE_URL ?? 'https://app.aw3.host/api';
const sdk = new AW3Client({ baseUrl, token });
const api = new AW3Api(baseUrl, token);

// ── MCP Server ───────────────────────────────────────────────────────────────

const server = new Server(
  { name: 'aw3-mcp-server', version: '2.0.0' },
  { capabilities: { tools: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOLS,
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    const result = await callTool(sdk, api, name, (args ?? {}) as Record<string, unknown>);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      content: [{ type: 'text', text: `Error: ${message}` }],
      isError: true,
    };
  }
});

// ── Start ────────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`[aw3-mcp] Server running on stdio — ${TOOLS.length} tools available`);
}

main().catch((err) => {
  console.error('[aw3-mcp] Fatal error:', err);
  process.exit(1);
});
