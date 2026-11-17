# AW3 Host SDK, CLI and MCP server

Client tooling for [AW3 Host](https://aw3.host), the multi-cloud deployment control plane: one API to deploy to Vercel, AWS, Cloudflare, Railway, Google Cloud, Azure, Fly.io, Render, DigitalOcean, Netlify, Supabase, Kubernetes, Hetzner, Linode, CoreWeave, RunPod and Modal, with canary and blue/green rollouts, automatic rollback, weighted and geo routing, failover and cost tracking.

| Package | What it is |
|---|---|
| [`@aw3/sdk`](packages/sdk) | TypeScript SDK for the AW3 REST API (`https://app.aw3.host/api`) |
| [`@aw3/cli`](packages/cli) | `aw3` command line: deploy, roll back, shift traffic, read logs and costs |
| [`aw3-sdk` (Python)](packages/sdk-python) | Python client: `pip install aw3-sdk` |
| [`@aw3/mcp-server`](packages/mcp-server) | MCP server so Claude, Cursor and other agents can deploy and operate across all 17 clouds |

## MCP quick start

Create an API token in the AW3 Host dashboard (Settings → API Tokens), then:

```bash
claude mcp add aw3 -- env AW3_TOKEN=aw3_your_token npx -y @aw3/mcp-server
```

See [packages/mcp-server](packages/mcp-server) for Cursor, Claude Desktop and other clients.

## Develop

```bash
pnpm install
pnpm build
```

## License

MIT © AW3 Technology, Inc. The AW3 Host platform itself is a hosted service; see [aw3.host](https://aw3.host).
