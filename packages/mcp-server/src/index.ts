#!/usr/bin/env node
/**
 * @aw3/mcp-server
 *
 * MCP (Model Context Protocol) server for the AW3 multi-cloud deployment
 * control plane.  Exposes 449 tools covering deployments, services, builds,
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

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { AW3Client } from '@aw3/sdk';
import { AW3Api, TOOLS, createAw3McpServer } from './hosted.js';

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

const server = createAw3McpServer(sdk, api);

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
