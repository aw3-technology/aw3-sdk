# AW3 Host SDK, CLI and MCP server

Client tooling for [AW3 Host](https://aw3.host), the multi-cloud deployment control plane: one API to deploy to Vercel, AWS, Cloudflare, Railway, Google Cloud, Azure, Fly.io, Render, DigitalOcean, Netlify, Supabase, Kubernetes, Hetzner, Linode, CoreWeave, RunPod and Modal, with canary and blue/green rollouts, automatic rollback, weighted and geo routing, failover and cost tracking.

| Package | What it is |
|---|---|
| [`@aw3/sdk`](packages/sdk) | TypeScript SDK for the AW3 REST API (`https://app.aw3.host/api`) |
| [`@aw3/cli`](packages/cli) | `aw3` command line: deploy, roll back, shift traffic, read logs and costs |
| [`aw3-sdk` (Python)](packages/sdk-python) | Python client: `pip install aw3-sdk` |
| [`@aw3/mcp-server`](packages/mcp-server) | MCP server so Claude, Cursor and other agents can deploy and operate across all 17 clouds |

## MCP quick start

The server is hosted at `https://app.aw3.host/api/mcp` (Streamable HTTP). Create an API token at [app.aw3.host/api-tokens](https://app.aw3.host/api-tokens), then:

```bash
claude mcp add --transport http aw3 https://app.aw3.host/api/mcp \
  --header "Authorization: Bearer $AW3_TOKEN"
```

Setup for Cursor, VS Code and stdio-only clients: [aw3.host/mcp](https://aw3.host/mcp) and [packages/mcp-server](packages/mcp-server).

## Develop

```bash
pnpm install
pnpm build
```

## License

MIT © AW3 Technology, Inc. The AW3 Host platform itself is a hosted service; see [aw3.host](https://aw3.host).
