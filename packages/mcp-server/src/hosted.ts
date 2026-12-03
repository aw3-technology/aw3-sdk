/**
 * Side-effect-free entry point (`@aw3/mcp-server/hosted`).
 *
 * The stdio binary (index.ts) and the AW3 API's hosted Streamable HTTP endpoint
 * (https://app.aw3.host/api/mcp) build the same MCP server from this module, so both
 * expose exactly the same tools with the same handlers.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import type { AW3Client } from '@aw3/sdk';
import { AW3Api } from './api.js';
import { TOOLS } from './tools/index.js';
import { callTool } from './handlers/index.js';

export { AW3Api, TOOLS, callTool };

export const SERVER_INFO = { name: 'aw3-mcp-server', version: '2.0.0' } as const;

/** An MCP server whose tools call the AW3 API through `sdk` and `api`. */
export function createAw3McpServer(sdk: AW3Client, api: AW3Api): Server {
  const server = new Server(SERVER_INFO, { capabilities: { tools: {} } });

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

  return server;
}
