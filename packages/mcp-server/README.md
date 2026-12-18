# @aw3/mcp-server

An [MCP (Model Context Protocol)](https://modelcontextprotocol.io) server for the [AW3](https://aw3.host) multi-cloud deployment control plane.

Connects any MCP-compatible AI client — **Claude Desktop**, **Claude Code**, **Cursor**, **Windsurf**, and others — directly to your live AW3 infrastructure so the AI can query deployments, manage traffic, analyze costs, and take actions on your behalf.

## What is MCP?

MCP is Anthropic's open standard for connecting AI models to external tools and data sources. Once this server is configured, your AI client can answer questions like:

- "What's the status of the last 5 deployments to production?"
- "Which services are currently running a canary? What percentage is the canary at?"
- "Show me our cloud costs by provider for the last 30 days."
- "Advance the canary for svc-api to the next step."
- "Roll back the failing deployment dep-xyz789."

---

## Hosted endpoint (no install)

The same tools are served over Streamable HTTP at `https://app.aw3.host/api/mcp`.

```bash
claude mcp add --transport http aw3 https://app.aw3.host/api/mcp
```

Clients that support MCP authorization sign you in with 1Profile: the endpoint's 401 points
at `https://app.aw3.host/.well-known/oauth-protected-resource/api/mcp` (RFC 9728), which names
1Profile as the authorization server (dynamic client registration + PKCE, scope `aw3`).
Tools then run as your AW3 user, with your org and role. Clients without OAuth can send an
AW3 API token instead: `Authorization: Bearer aw3_…`.

---

## Installation

### Hosted (recommended)

Nothing to install. The server runs at `https://app.aw3.host/api/mcp` over Streamable HTTP and serves the same tools as this package. Create an API token at [app.aw3.host/api-tokens](https://app.aw3.host/api-tokens) (or `aw3 tokens create --name "mcp-claude" --expires 365d`); the token's organization, role and scopes apply to every tool call, so a viewer token gives a read-only agent.

**Claude Code**

```bash
claude mcp add --transport http aw3 https://app.aw3.host/api/mcp \
  --header "Authorization: Bearer $AW3_TOKEN"
```

**Cursor** (`~/.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "aw3": {
      "url": "https://app.aw3.host/api/mcp",
      "headers": { "Authorization": "Bearer aw3_your_token" }
    }
  }
}
```

**VS Code** (`.vscode/mcp.json`)

```json
{
  "servers": {
    "aw3": {
      "type": "http",
      "url": "https://app.aw3.host/api/mcp",
      "headers": { "Authorization": "Bearer ${input:aw3-token}" }
    }
  },
  "inputs": [{ "id": "aw3-token", "type": "promptString", "description": "AW3 API token", "password": true }]
}
```

**Claude Desktop and other stdio-only clients** — bridge to the hosted endpoint with [mcp-remote](https://www.npmjs.com/package/mcp-remote):

```json
{
  "mcpServers": {
    "aw3": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://app.aw3.host/api/mcp", "--header", "Authorization:${AUTH_HEADER}"],
      "env": { "AUTH_HEADER": "Bearer aw3_your_token_here" }
    }
  }
}
```

### Local (stdio)

Run the same tools on your machine with the npm package:

```bash
claude mcp add aw3 -e AW3_TOKEN=aw3_your_token -- npx -y @aw3/mcp-server
```

Or in a client's JSON config:

```json
{
  "mcpServers": {
    "aw3": {
      "command": "npx",
      "args": ["-y", "@aw3/mcp-server"],
      "env": { "AW3_TOKEN": "aw3_your_token_here" }
    }
  }
}
```

From source instead:

```bash
git clone https://github.com/aw3-technology/aw3-sdk && cd aw3-sdk
pnpm install && pnpm build
claude mcp add aw3 -- env AW3_TOKEN=aw3_your_token node "$PWD/packages/mcp-server/dist/index.js"
```

---

## Configuration

### Self-hosted AW3

If you're running AW3 on your own infrastructure, set `AW3_BASE_URL` to point at your API:

```json
{
  "env": {
    "AW3_TOKEN": "aw3_your_token_here",
    "AW3_BASE_URL": "https://api.yourcompany.com"
  }
}
```

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `AW3_TOKEN` | **Yes** | — | Bearer token from Settings → API Tokens |
| `AW3_BASE_URL` | No | `https://app.aw3.host/api` | Override API base URL for self-hosted instances |

---

## Available Tools

### Services

| Tool | Description |
|------|-------------|
| `list_services` | List services in an environment (id, name, type, status, deploy URL) |
| `get_service` | Get full details for a single service |

### Deployments

| Tool | Description |
|------|-------------|
| `list_deployments` | List recent deployments with status, commit SHA, and strategy |
| `get_deployment` | Get full details and current status of a deployment |
| `deploy_service` | Trigger a new deployment (standard, blue-green, or canary) from a branch or commit, to every target or one `targetId` |
| `rollback_deployment` | Roll back to the last successful or a specific deployment |
| `get_deployment_logs` | Fetch build and runtime logs for a deployment |

### Traffic Routing

| Tool | Description |
|------|-------------|
| `get_traffic_status` | Current traffic weights, canary state, and health per service |
| `advance_canary` | Advance a canary to the next ramp step: [1%, 5%, 10%, 25%, 50%, 100%] |
| `rollback_canary` | Abort a canary: 0% canary, 100% stable instantly |
| `set_traffic_weights` | Manually set percentage weights across provider targets |

### Costs

| Tool | Description |
|------|-------------|
| `get_cost_summary` | Cost summary by provider, service, and category for a date range |
| `get_cost_breakdown` | Detailed cost breakdown grouped by provider, category, service, or region |

### Secrets

| Tool | Description |
|------|-------------|
| `list_secrets` | List secret **keys** for an environment (values are never returned) |

### Providers

| Tool | Description |
|------|-------------|
| `list_providers` | List all cloud provider accounts with type and status |
| `get_provider_health` | Bulk health status of all registered providers |
| `check_provider_health` | On-demand credential health check for a specific provider |

### Recommendations

| Tool | Description |
|------|-------------|
| `list_recommendations` | List active AI-generated cost and performance recommendations |
| `generate_recommendations` | Trigger the AI engine to generate fresh recommendations |

### Organization

| Tool | Description |
|------|-------------|
| `list_orgs` | List all organizations the token has access to |
| `list_projects` | List projects within an organization |
| `list_environments` | List environments within a project |

### Vercel Cloud

AW3-managed Vercel projects — your org gets isolated projects in the shared AW3 Vercel account, namespaced as `aw3-{orgSlug}-{appName}`. Requires `AW3_VERCEL_TOKEN` to be set on the AW3 server.

| Tool | Description |
|------|-------------|
| `vercel_status` | Check whether Vercel Cloud is configured + per-plan project quotas |
| `vercel_check_quota` | Show project count vs the org plan limit |
| `vercel_list_projects` | List the org's AW3-managed Vercel projects |
| `vercel_get_project` | Get details for one Vercel project |
| `vercel_create_project` | Create a new Vercel project (idempotent) |
| `vercel_delete_project` | Permanently delete a Vercel project |
| `vercel_list_env_keys` | List env var KEYS only (values are write-only) |
| `vercel_set_env_vars` | Bulk-set env vars on a Vercel project |
| `vercel_delete_env_var` | Delete a single env var by ID |
| `vercel_trigger_deploy` | Trigger a deployment from a git ref |
| `vercel_list_deployments` | List recent deployments |
| `vercel_list_domains` | List custom domains and verification status |
| `vercel_add_domain` | Add a custom domain |
| `vercel_remove_domain` | Remove a custom domain |
| `vercel_evict_cache` | Force-refresh the cached project list |

---

## Example Interactions

Once configured, you can ask your AI client natural-language questions:

**Deployment status**
> "What are the last 5 deployments to svc-api and what's their status?"

**Canary management**
> "Is there an active canary on svc-checkout? What percent is it at? Advance it to the next step."

**Incident response**
> "The API is returning 500s. Find the most recent deployment and roll it back."

**Cost analysis**
> "Break down our cloud costs by provider for February 2026."

**Health check**
> "Check the health of all our cloud provider credentials."

**Recommendations**
> "Generate fresh AI recommendations for project proj-abc123 and show me the top 3."

---

## Security

- **Token scope**: Use a read-only or scoped token when you only need query access. Create a separate write-capable token only when you need the AI to take actions (deploy, rollback, etc.).
- **Secret values**: The `list_secrets` tool returns only key names, never secret values. This is enforced by the AW3 API itself.
- **Confirmation**: By default, Claude will confirm before taking destructive or irreversible actions (deploys, rollbacks, traffic changes). You can adjust this in your AI client's settings.

---

## Troubleshooting

**Server not appearing in Claude Desktop**
- Ensure `AW3_TOKEN` is set in the `env` block of the config, not as a shell variable.
- Restart Claude Desktop after editing the config file.
- Check the Claude Desktop logs: `~/Library/Logs/Claude/mcp*.log` (macOS).

**`AW3_TOKEN environment variable is required` error**
- Verify the token is in the `env` block of your MCP config.
- Make sure there are no extra spaces around the token value.

**`401 Unauthorized` errors**
- The token may be expired. Generate a new one: `aw3 tokens create --name "mcp-claude"`.

**Connection refused / network errors**
- Confirm `AW3_BASE_URL` is correct (or unset to use the default `https://app.aw3.host/api`).
- Check that your network allows outbound HTTPS to the AW3 API.

---

## License

MIT
