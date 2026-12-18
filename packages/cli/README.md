# @aw3/cli — AW3 Command-Line Interface

The official CLI for the [AW3 Host](https://aw3.host) multi-cloud deployment control plane. Deploy services, manage traffic, rotate secrets and analyze costs across 17 platforms from your terminal.

## Installation

```bash
npm install -g @aw3/cli
# or
pnpm add -g @aw3/cli
```

Verify the installation:

```bash
aw3 --version   # 1.0.0
aw3 --help
```

---

## Quick Start

```bash
# 1. Authenticate
aw3 login

# 2. Deploy a service
aw3 deploy --service svc-abc123 --commit a1b2c3d

# 3. Tail deployment logs
aw3 logs --deployment dep-abc123 --follow

# 4. Check status
aw3 status --service svc-abc123
```

**Natural language mode** — any unrecognized first argument is sent to the AI intent API:

```bash
aw3 "deploy main branch to production with blue-green"
aw3 "roll back the api service to yesterday's build"
aw3 "show me services with degraded health"
```

---

## Configuration

The CLI resolves credentials and the API URL in this priority order:

1. **Explicit CLI flags** (e.g. `--token`, `--url`)
2. **Environment variables**: `AW3_TOKEN`, `AW3_URL`
3. **Config file**: `~/.aw3/config.json` (written by `aw3 login`)

The config file is created at mode `0600` (user-only read/write). Example:

```json
{
  "token": "aw3_aabbccdd...",
  "baseUrl": "https://app.aw3.host/api"
}
```

For CI/CD, set environment variables instead of using the config file:

```bash
export AW3_TOKEN=aw3_aabbccdd...
export AW3_URL=https://app.aw3.host/api
```

---

## Global Flags

| Flag | Description |
|------|-------------|
| `--json` | Output raw JSON (useful for scripting and `jq`) |
| `--token <token>` | Override API token for this invocation |
| `--url <url>` | Override API base URL for this invocation |
| `-h, --help` | Show help for any command |
| `-V, --version` | Print CLI version |

---

## Commands

| Command | Description |
|---------|-------------|
| `aw3 login` | Authenticate and save credentials |
| `aw3 deploy` | Deploy a service |
| `aw3 logs` | Stream or fetch deployment logs |
| `aw3 rollback` | Roll back to a previous deployment |
| `aw3 status` | Show recent deployment status |
| `aw3 intent` | Natural language deploy intent |
| `aw3 secrets` | Manage environment secrets |
| `aw3 pipelines` | Manage deployment pipelines |
| `aw3 builds` | Manage CI builds |
| `aw3 alerts` | Manage alert rules and firings |
| `aw3 incidents` | View and manage incidents |
| `aw3 budgets` | Manage cloud spend budgets |
| `aw3 members` | Manage org team members |
| `aw3 tokens` | Manage API tokens |
| `aw3 audit` | View immutable audit log |
| `aw3 drift` | Infrastructure drift detection |
| `aw3 falcyon` | Falcyon source-code security checks |
| `aw3 preview` | Manage preview environments |
| `aw3 traffic` | Manage traffic routing |
| `aw3 costs` | Analyze cloud spend |
| `aw3 recs` | AI-powered recommendations |
| `aw3 domains` | Manage custom domains |
| `aw3 orgs` | Manage organizations |
| `aw3 projects` | Manage projects |
| `aw3 envs` | Manage environments |
| `aw3 services` | Manage services |
| `aw3 providers` | Manage cloud provider accounts |
| `aw3 manifest` | Deploy from `aw3.yaml` |
| `aw3 dev` | Local cloud emulator |
| `aw3 debug` | Interactive troubleshooting TUI |
| `aw3 completion` | Shell completion scripts |

---

### `aw3 login`

Authenticate with AW3 and save credentials to `~/.aw3/config.json`.

```
aw3 login [options]

Options:
  --url <url>     API base URL (default: https://app.aw3.host/api)
  --token <token> API token (skips interactive prompt)
```

**Interactive mode** — prompts for API URL then token:

```bash
$ aw3 login
? API URL: https://app.aw3.host/api
? API Token: aw3_••••••••
✔ Authenticated. Config saved to ~/.aw3/config.json
```

Token format: `aw3_` followed by 64 hex characters. Generate tokens from the dashboard under **Settings > API Tokens** or via `aw3 tokens create`.

---

### `aw3 deploy`

Trigger a deployment for a service.

```
aw3 deploy [options]

Options:
  --service <id>          Service ID to deploy (required)
  --commit <sha>          Git commit SHA to associate with the deployment
  --message <msg>         Commit message for the audit trail
  --branch <branch>       Branch to build when no --commit is given
                          (default: the project's default branch)
  --target <id>           Deploy to only this provider target
                          (default: every active target)
  --strategy <strategy>   Deployment strategy: standard | blue-green | canary
                          (default: standard)
  --intent <text>         Natural language deployment intent (uses AI backend)
  --json                  Output result as JSON
```

**Examples:**

```bash
# Standard deployment
aw3 deploy --service svc-abc123

# Pin to a commit SHA
aw3 deploy --service svc-abc123 --commit a1b2c3d --message "fix: auth timeout"

# Blue-green deployment
aw3 deploy --service svc-abc123 --strategy blue-green

# Canary deployment (starts at 5% traffic)
aw3 deploy --service svc-abc123 --strategy canary

# Natural language intent
aw3 deploy --service svc-abc123 --intent "deploy to cheapest EU region with canary"
```

The CLI polls the deployment status every 2 seconds until it reaches a terminal state (`RUNNING`, `FAILED`, `CANCELLED`, or `ROLLED_BACK`), with a maximum wait of 30 minutes.

**Output:**

```
✔ Deployment started: dep-xyz789
  Status:  RUNNING
  Commit:  a1b2c3d
  URL:     https://my-api.aw3.app
```

---

### `aw3 logs`

Stream or fetch deployment logs.

```
aw3 logs [options]

Options:
  --deployment <id>  Deployment ID (required)
  --follow, -f       Stream live logs (SSE) until deployment reaches terminal state
  --json             Output log entries as JSON objects
```

**Examples:**

```bash
# Fetch stored logs for a completed deployment
aw3 logs --deployment dep-abc123

# Stream live logs during an active deployment
aw3 logs --deployment dep-abc123 --follow
```

Log entries are colored by severity:
- `ERROR` — red
- `WARN` — yellow
- `DEBUG` — dim gray
- `INFO` — white (default)

---

### `aw3 rollback`

Roll back a service to a previous deployment.

```
aw3 rollback [options]

Options:
  --deployment <id>  Current deployment ID to roll back from (required)
  --to <id>          Target deployment ID to roll back to (default: last successful)
  --yes, -y          Skip confirmation prompt
  --json             Output result as JSON
```

**Examples:**

```bash
# Roll back to the most recent successful deployment
aw3 rollback --deployment dep-abc123

# Roll back to a specific earlier deployment
aw3 rollback --deployment dep-abc123 --to dep-xyz789 --yes
```

---

### `aw3 status`

Show recent deployments for a service or all services.

```
aw3 status [options]

Options:
  --service <id>  Filter to a specific service
  --all           Show deployments for all services
  --limit <n>     Number of deployments to show (default: 10, max: 100)
  --json          Output as JSON
```

**Examples:**

```bash
# Latest deployments for a service
aw3 status --service svc-abc123

# Last 50 deployments across all services
aw3 status --all --limit 50
```

**Output:**

```
ID              Status   Commit   Created             URL
dep-abc123      RUNNING  a1b2c3d  2026-02-28 14:32    https://my-api.aw3.app
dep-xyz789      FAILED   b2c3d4e  2026-02-28 12:11    —
```

---

### `aw3 intent`

Resolve a natural language deployment intent using the AI backend.

```
aw3 intent <text> [options]

Arguments:
  <text>   Natural language description of what to deploy (required)

Options:
  --execute    Execute the generated plan immediately (default: dry run)
  --json       Output plan as JSON
```

**Examples:**

```bash
# Dry run — shows what would be done
aw3 intent "deploy the main branch to staging"

# Execute the plan
aw3 intent "roll back the worker service to last week" --execute
```

This is equivalent to prefixing any text as the first argument to `aw3`:

```bash
# These are identical:
aw3 intent "deploy main to production"
aw3 "deploy main to production"
```

---

### `aw3 secrets`

Manage environment secrets. Secret **values are never returned** by the API.

#### `aw3 secrets list`

```
aw3 secrets list [options]

Options:
  --env <id>  Environment ID (required)
  --json      Output as JSON
```

```bash
aw3 secrets list --env env-abc123
```

**Output:**

```
Key             Updated              Last Rotated
DATABASE_URL    2026-02-28 10:00     2026-02-01
STRIPE_KEY      2026-02-20 09:00     —
```

#### `aw3 secrets set`

```
aw3 secrets set KEY=value [KEY2=value2 ...] [options]

Options:
  --env <id>  Environment ID (required)
  --json      Output as JSON
```

```bash
aw3 secrets set DATABASE_URL="postgres://..." REDIS_URL="redis://..." --env env-abc123
```

If a secret with the same key already exists, it is deleted and recreated with the new value.

#### `aw3 secrets delete`

```
aw3 secrets delete <key> [options]

Options:
  --env <id>  Environment ID (required)
```

```bash
aw3 secrets delete OLD_API_KEY --env env-abc123
```

---

### `aw3 providers`

Manage cloud provider accounts.

#### `aw3 providers list`

```bash
aw3 providers list [--limit <n>] [--json]
```

**Output:**

```
ID            Provider  Name              Status     Verified
acct-abc123   aws       AWS Production    healthy    2026-02-01
acct-xyz789   gcp       GCP Staging       degraded   2026-01-15
```

#### `aw3 providers get`

```bash
aw3 providers get <id> [--json]
```

#### `aw3 providers create`

```
aw3 providers create [options]

Options:
  --provider <name>        Provider slug (required) — see supported values below
  --name <display>         Human-readable account name (required)
  --credentials <json>     JSON-encoded credentials string (required)
  --scopes <list>          Comma-separated capability scopes
  --tags <json>            JSON key/value tags, e.g. '{"env":"prod"}'
  --json                   Output result as JSON
```

```bash
aw3 providers create \
  --provider aws \
  --name "AWS Production" \
  --credentials '{"accessKeyId":"AKIA...","secretAccessKey":"...","region":"us-east-1"}' \
  --tags '{"env":"production","team":"platform"}'
```

**Supported provider slugs:**

| Slug | Provider |
|------|----------|
| `aws` | Amazon Web Services |
| `gcp` | Google Cloud Platform |
| `azure` | Microsoft Azure |
| `vercel` | Vercel |
| `cloudflare` | Cloudflare Workers / Pages |
| `railway` | Railway |
| `digitalocean` | DigitalOcean App Platform |
| `kubernetes` | Generic Kubernetes |
| `flyio` | Fly.io |
| `render` | Render |
| `netlify` | Netlify |
| `supabase` | Supabase |
| `planetscale` | PlanetScale |
| `hetzner` | Hetzner Cloud |
| `equinix` | Equinix Metal |
| `linode` | Akamai / Linode |
| `coreweave` | CoreWeave (GPU) |
| `runpod` | RunPod (GPU) |
| `ovh` | OVHcloud |
| `modal` | Modal |
| `deno` | Deno Deploy |
| `fastly` | Fastly Compute |
| `oci` | Oracle Cloud (OCI) |
| `pnap` | phoenixNAP |
| `latitude` | Latitude.sh |
| `neon` | Neon (Serverless Postgres) |
| `turso` | Turso (SQLite edge) |
| `upstash` | Upstash (Redis / Kafka / QStash) |
| `cloudflared1` | Cloudflare D1 (Edge SQLite) |
| `fermyon` | Fermyon Cloud (Spin WASM) |
| `wasmcloud` | WasmCloud (WADM actors) |

#### `aw3 providers delete`

```bash
aw3 providers delete <id> [--yes]
```

#### `aw3 providers health`

```
aw3 providers health [options]

Options:
  --provider <id>  Check a single provider (default: check all)
  --json           Output as JSON
```

```bash
# Check all providers at once
aw3 providers health

# Check a specific provider
aw3 providers health --provider acct-abc123
```

---

### `aw3 traffic`

Manage traffic routing strategies for services.

#### `aw3 traffic status`

Show the current traffic configuration for a service.

```bash
aw3 traffic status --service svc-abc123 [--json]
```

**Output:**

```
Strategy:  canary
Canary %:  10

Target              Weight
tgt-stable          90%
tgt-canary          10%
```

#### `aw3 traffic weights`

Set arbitrary traffic weights across provider targets. Weights must sum to 100.

```bash
aw3 traffic weights --service svc-abc123 tgt-us-east=70 tgt-eu-west=30
```

#### `aw3 traffic blue-green`

Start a blue/green deployment. The green target is deployed while blue continues to serve 100% of traffic.

```bash
aw3 traffic blue-green --service svc-abc123 --green tgt-green-id [--commit a1b2c3d]
```

#### `aw3 traffic promote`

Promote the green target to 100% traffic (blue drops to 0%).

```bash
aw3 traffic promote --service svc-abc123
```

#### `aw3 traffic canary`

Start a canary deployment at an initial traffic weight.

```
aw3 traffic canary [options]

Options:
  --service <id>   Service ID (required)
  --canary <id>    Canary target ID (required)
  --stable <id>    Stable target ID (required)
  --weight <n>     Initial canary weight % (default: 5)
```

```bash
aw3 traffic canary --service svc-abc123 --canary tgt-canary --stable tgt-stable --weight 5
```

#### `aw3 traffic canary-advance`

Advance canary traffic through ramp steps: `1 → 5 → 10 → 25 → 50 → 100`.

```bash
aw3 traffic canary-advance --service svc-abc123
```

#### `aw3 traffic canary-rollback`

Roll back canary to 0%, sending all traffic back to the stable target.

```bash
aw3 traffic canary-rollback --service svc-abc123
```

#### `aw3 traffic geo`

Set geography-based routing rules.

```bash
aw3 traffic geo --service svc-abc123 \
  --rules '[{"region":"us","targetId":"tgt-us","geoPrefix":"US"},{"region":"eu","targetId":"tgt-eu","geoPrefix":"EU"}]'
```

---

### `aw3 costs`

Analyze cloud spend.

#### `aw3 costs summary`

```
aw3 costs summary [options]

Options:
  --from <date>     Start date (ISO 8601, e.g. 2026-01-01)
  --to <date>       End date (ISO 8601)
  --service <id>    Filter to a specific service
  --json            Output as JSON
```

```bash
aw3 costs summary --from 2026-01-01 --to 2026-01-31
```

**Output:**

```
Total: $1,234.56

By Provider:
  aws          $890.12   (72%)
  gcp          $344.44   (28%)

By Category:
  compute      $780.00   (63%)
  storage      $320.56   (26%)
  network      $134.00   (11%)
```

#### `aw3 costs breakdown`

```
aw3 costs breakdown [options]

Options:
  --group-by <dim>  Grouping dimension: provider | category | service | region
                    (default: provider)
  --from <date>     Start date
  --to <date>       End date
  --json            Output as JSON
```

```bash
aw3 costs breakdown --group-by service --from 2026-01-01 --to 2026-01-31
```

---

### `aw3 recs`

AI-powered recommendations for cost savings, reliability, security, and performance.

#### `aw3 recs list`

```bash
aw3 recs list [--project <id>] [--impact <level>] [--json]
```

**Output:**

```
ID            Impact    Title                                    Savings/mo
rec-abc123    HIGH      Downsize over-provisioned API workers    $120.00
rec-xyz789    MEDIUM    Enable request caching on CDN edge       $45.00
rec-def456    LOW       Remove unused staging provider account   $8.00
```

#### `aw3 recs generate`

Trigger a fresh AI analysis for a project.

```bash
aw3 recs generate --project proj-abc123
```

#### `aw3 recs apply`

Apply a recommendation.

```bash
aw3 recs apply rec-abc123 [--yes]
```

#### `aw3 recs dismiss`

Dismiss a recommendation.

```bash
aw3 recs dismiss rec-abc123
```

---

### `aw3 orgs`

Manage organizations.

#### `aw3 orgs list`

```bash
aw3 orgs list [--limit <n>] [--json]
```

**Output:**

```
ID            Slug         Plan      Created
org-abc123    acme-corp    pro       2025-01-15
org-xyz789    side-proj    starter   2026-02-01
```

#### `aw3 orgs get`

```bash
aw3 orgs get <id> [--json]
```

---

### `aw3 projects`

Manage projects within an organization.

#### `aw3 projects list`

```bash
aw3 projects list --org <orgId> [--limit <n>] [--json]
```

#### `aw3 projects get`

```bash
aw3 projects get <id> [--json]
```

#### `aw3 projects create`

```
aw3 projects create [options]

Options:
  --org <id>         Organization ID (required)
  --name <name>      Project name (required)
  --description <d>  Optional description
  --repo <url>       Git repository URL
  --branch <branch>  Default deployment branch (default: main)
  --json             Output as JSON
```

```bash
aw3 projects create \
  --org org-abc123 \
  --name "my-api" \
  --repo "https://github.com/acme/my-api" \
  --branch main
```

#### `aw3 projects delete`

```bash
aw3 projects delete <id> [--yes]
```

---

### `aw3 envs`

Manage deployment environments.

#### `aw3 envs list`

```bash
aw3 envs list --project <projectId> [--json]
```

**Output:**

```
ID            Name         Production   Auto-Deploy Branch
env-abc123    production   yes          main
env-xyz789    staging      no           develop
```

#### `aw3 envs get`

```bash
aw3 envs get <id> [--json]
```

---

### `aw3 services`

Manage services within an environment.

#### `aw3 services list`

```bash
aw3 services list --env <envId> [--json]
```

**Output:**

```
ID            Name         Runtime    Updated
svc-abc123    api          node       2026-02-28 14:32
svc-xyz789    worker       python     2026-02-27 09:00
```

#### `aw3 services get`

```bash
aw3 services get <id> [--json]
```

#### `aw3 services health`

Show recent health check results for a service.

```bash
aw3 services health --service <id> [--limit <n>] [--json]
```

**Output:**

```
Status   Latency   HTTP   Checked
healthy  42ms      200    2026-02-28 14:35
healthy  38ms      200    2026-02-28 14:30
failed   —         503    2026-02-28 14:25
```

---

### `aw3 domains`

Manage custom domains and SSL certificates.

#### `aw3 domains list`

```bash
aw3 domains list [--service <id>] [--json]
```

**Output:**

```
ID            Hostname           SSL      Verified   Expires
dom-abc123    api.example.com    active   yes        2026-11-15
dom-xyz789    app.example.com    pending  no         —
```

#### `aw3 domains get`

```bash
aw3 domains get <id> [--json]
```

#### `aw3 domains create`

```
aw3 domains create [options]

Options:
  --hostname <host>   Domain hostname (required), e.g. api.example.com
  --service <id>      Service ID to attach domain to (required)
  --json              Output as JSON
```

```bash
aw3 domains create --hostname api.example.com --service svc-abc123
```

#### `aw3 domains delete`

```bash
aw3 domains delete <id> [--yes]
```

#### `aw3 domains verify`

Check DNS verification status. Shows the TXT record you must add to your DNS provider.

```bash
aw3 domains verify <id> [--json]
```

**Output:**

```
TXT Record:  _aw3-verify.api.example.com  →  aw3-verify=abc123def456
Verified:    no

Add the TXT record to your DNS provider, then run this command again.
```

#### `aw3 domains ssl`

Provision an SSL/TLS certificate for a verified domain.

```bash
aw3 domains ssl <id> [--json]
```

#### `aw3 domains expiring`

List domains with certificates expiring within 30 days.

```bash
aw3 domains expiring [--days <n>] [--json]
```

---

### `aw3 pipelines`

Manage deployment pipelines with multi-stage DAG execution, approval gates, and event triggers.

#### `aw3 pipelines list`

```bash
aw3 pipelines list [--limit <n>] [--json]
```

Lists the org's active pipelines with stage count, run count, last run time and the latest run's status.

#### `aw3 pipelines get`

```bash
aw3 pipelines get <id> [--json]
```

Shows pipeline definition including stage names, step types, and dependencies.

#### `aw3 pipelines run`

```bash
aw3 pipelines run <id> [--json]
```

Starts a run of the pipeline's current definition and prints the run ID.

#### `aw3 pipelines runs`

```bash
aw3 pipelines runs <id> [--limit <n>] [--json]
```

List runs for a pipeline, including status, who triggered it, and duration.

#### `aw3 pipelines approve`

Approve (or reject) an approval gate stage within an active run:

```bash
aw3 pipelines approve <pipelineId> <runId> <stageId> [--reject]
```

```bash
# Approve a gate to continue the pipeline
aw3 pipelines approve pipe-abc run-xyz stage-approval-1

# Reject — pipeline halts
aw3 pipelines approve pipe-abc run-xyz stage-approval-1 --reject
```

#### `aw3 pipelines cancel`

```bash
aw3 pipelines cancel <pipelineId> <runId>
```

---

### `aw3 builds`

Manage CI builds — trigger, inspect, stream logs, and cancel.

#### `aw3 builds list`

```bash
aw3 builds list [--service <id>] [--project <id>] [--limit <n>] [--json]
```

**Output:**

```
ID          STATUS     BRANCH   COMMIT   DURATION  STARTED
bld-abc123  COMPLETED  main     a1b2c3d  42s       2026-03-01 14:30
bld-xyz789  FAILED     feat/x   b2c3d4e  18s       2026-03-01 12:00
```

#### `aw3 builds get`

```bash
aw3 builds get <id> [--json]
```

#### `aw3 builds trigger`

```bash
aw3 builds trigger --service <id> [--branch <branch>] [--commit <sha>] [--json]
```

```bash
aw3 builds trigger --service svc-abc123 --branch main
# Stream logs: aw3 builds logs bld-abc123 --follow
```

#### `aw3 builds logs`

```bash
aw3 builds logs <id> [--follow]
```

#### `aw3 builds cancel`

```bash
aw3 builds cancel <id>
```

---

### `aw3 alerts`

Manage alert rules and view recent firings.

#### `aw3 alerts list`

```bash
aw3 alerts list [--limit <n>] [--json]
```

**Output:**

```
ID          NAME                     METRIC                   CONDITION  STATUS
rule-abc    High failure rate        deployment_failure_rate  gt 20      ACTIVE
rule-xyz    Cost spike               cost_usd                 gt 1000    INACTIVE
```

#### `aw3 alerts get`

```bash
aw3 alerts get <id> [--json]
```

#### `aw3 alerts create`

```
aw3 alerts create [options]

Options:
  --name <name>        Rule name (required)
  --metric <metric>    Metric to watch (required): deployment_failure_rate | cost_usd |
                       deployment_count | error_rate | p99_latency_ms | etc.
  --operator <op>      Operator (required): gt | lt | gte | lte | eq
  --threshold <n>      Threshold value (required)
  --window <minutes>   Evaluation window in minutes (default: 60)
  --severity <level>   critical | warning | info (default: warning)
  --service <id>       Scope alert to a specific service
```

```bash
aw3 alerts create \
  --name "High error rate" \
  --metric deployment_failure_rate \
  --operator gt \
  --threshold 20 \
  --severity critical \
  --window 30
```

#### `aw3 alerts delete`

```bash
aw3 alerts delete <id>
```

#### `aw3 alerts firings`

```bash
aw3 alerts firings [--json]
```

List recent alert firings from the last 7 days with severity and resolution status.

---

### `aw3 incidents`

View and manage operational incidents.

#### `aw3 incidents list`

```bash
aw3 incidents list [--status open|resolved|all] [--limit <n>] [--json]
```

**Output:**

```
ID          TITLE                    SEVERITY  STATUS    STARTED
inc-abc123  API latency spike        P1        OPEN      2026-03-01 14:20
inc-xyz789  Deploys stuck in queue   P2        RESOLVED  2026-02-28 09:00
```

#### `aw3 incidents get`

```bash
aw3 incidents get <id> [--json]
```

#### `aw3 incidents ack`

Acknowledge an incident to indicate someone is working on it:

```bash
aw3 incidents ack <id> [--message "Looking into this now"]
```

#### `aw3 incidents resolve`

```bash
aw3 incidents resolve <id> [--message "Fixed by reverting dep-xyz"] [--json]
```

---

### `aw3 budgets`

Manage cloud spend budgets with configurable thresholds and alerts.

#### `aw3 budgets list`

```bash
aw3 budgets list [--json]
```

**Output:**

```
ID          NAME          LIMIT       SPENT       UTILIZATION  STATUS
bud-abc     AWS Monthly   $2,000.00   $1,456.80   72.8%        ACTIVE
bud-xyz     Total Infra   $5,000.00   $4,980.00   99.6%        ACTIVE
```

#### `aw3 budgets get`

```bash
aw3 budgets get <id> [--json]
```

Shows a visual utilization bar alongside alert thresholds.

#### `aw3 budgets create`

```
aw3 budgets create [options]

Options:
  --name <name>        Budget name (required)
  --limit <amount>     Limit in USD (required), e.g. 500
  --period <period>    monthly | quarterly | annual (default: monthly)
  --provider <slug>    Scope to a provider (e.g. aws)
  --service <id>       Scope to a specific service
  --alerts <pcts>      Alert at comma-separated percentages (e.g. 75,90,100)
```

```bash
aw3 budgets create \
  --name "API Prod AWS" \
  --limit 1000 \
  --period monthly \
  --provider aws \
  --alerts 75,90,100
```

#### `aw3 budgets delete`

```bash
aw3 budgets delete <id>
```

---

### `aw3 members`

Manage team members in the org.

#### `aw3 members list`

```bash
aw3 members list [--json]
```

**Output:**

```
USER ID   NAME           EMAIL                   ROLE    JOINED
usr-abc   Alice Chen     alice@acme.com          admin   2025-11-01
usr-xyz   Bob Kumar      bob@acme.com            member  2026-01-15
```

#### `aw3 members invite`

```bash
aw3 members invite --email <email> [--role admin|member|viewer] [--json]
```

```bash
aw3 members invite --email engineer@acme.com --role member
```

#### `aw3 members role`

Change a member's role:

```bash
aw3 members role <userId> --role <role>
```

#### `aw3 members remove`

```bash
aw3 members remove <userId> [--yes]
```

---

### `aw3 tokens`

Manage scoped API tokens for CI/CD and programmatic access. Token values are shown once on creation and never again.

#### `aw3 tokens list`

```bash
aw3 tokens list [--json]
```

**Output:**

```
ID          NAME            PREFIX    SCOPES              LAST USED
tok-abc123  github-actions  aw3_aa…   deployments:write   2026-03-01
tok-xyz789  monitoring      aw3_bb…   costs:read          never
```

#### `aw3 tokens create`

```
aw3 tokens create [options]

Options:
  --name <name>       Token name (required)
  --scopes <scopes>   Comma-separated scopes (required):
                        deployments:read, deployments:write,
                        secrets:read, secrets:write,
                        providers:read, providers:write,
                        policies:read, policies:write,
                        costs:read
  --expires <days>    Expiry in days (1–365, optional)
```

```bash
aw3 tokens create \
  --name "github-actions-prod" \
  --scopes "deployments:write,secrets:read" \
  --expires 365
```

The token value is displayed once — copy it immediately and store it as a secret.

#### `aw3 tokens revoke`

```bash
aw3 tokens revoke <id>
```

---

### `aw3 audit`

View the immutable, hash-chained audit log. All platform actions (deployments, secret changes, member changes, etc.) are recorded.

#### `aw3 audit list`

```
aw3 audit list [options]

Options:
  --limit <n>         Number of entries (default: 50, max: 200)
  --action <action>   Filter by action type (e.g. deployment.created)
  --resource <res>    Filter by resource type (e.g. deployment)
  --user <userId>     Filter by user ID
  --outcome <out>     Filter: success | failure
  --since <date>      Start time (ISO 8601)
  --until <date>      End time (ISO 8601)
```

```bash
# Recent failures
aw3 audit list --outcome failure --limit 20

# All deployment actions this week
aw3 audit list --action deployment.created --since 2026-02-24T00:00:00Z

# Filter by user
aw3 audit list --user usr-abc123
```

**Output:**

```
TIME                   USER         ACTION               RESOURCE    OUTCOME
2026-03-01 14:32:00   usr-abc      deployment.created   deployment  SUCCESS
2026-03-01 14:10:00   usr-xyz      secret.updated       secret      SUCCESS
2026-03-01 13:55:00   usr-abc      member.invited       member      FAILURE
```

#### `aw3 audit verify`

Verify the cryptographic hash-chain integrity of the audit log:

```bash
aw3 audit verify
```

```
✔ Audit log integrity verified — hash chain is intact
```

---

### `aw3 drift`

Infrastructure drift detection — org-wide scans compare live provider state against AW3's desired state and store a report.

#### `aw3 drift list`

```bash
aw3 drift list [--limit <n>] [--json]
```

Lists recent drift reports with drifted, missing, unmanaged (ghost) and in-sync resource counts, plus a summary line.

#### `aw3 drift scan`

Run an on-demand scan (admin only), optionally limited to one provider account:

```bash
aw3 drift scan [--provider-account <id>] [--json]
```

Prints the report ID and a table of any drifted, missing or unmanaged resources.

#### `aw3 drift reconcile`

Reconcile every drifted/missing resource in a report back to the desired state (admin only):

```bash
aw3 drift reconcile <reportId> [--json]
```

---

### `aw3 falcyon`

[Falcyon](https://falcyon.com) source-code security checks. Scores run 0–100: 85+ `clear`, 65+ `review`, 40+ `risky`, below 40 `dangerous`.

#### `aw3 falcyon score`

The latest score of a service's repository, with a link to the report — or a link to scan it. Never starts a scan.

```bash
aw3 falcyon score <serviceId> [--json]
```

#### `aw3 falcyon scan`

Scan the repository now (member role) and wait up to 20 s. Without `--commit`, the latest deployed commit is scanned (or the default branch).

```bash
aw3 falcyon scan <serviceId> [--commit <sha>] [--json]
```

Exit codes, for CI gates: `0` clear/review, `1` risky/dangerous, `2` no result (Falcyon unavailable, the scan is still running, or the request failed).

```bash
aw3 falcyon scan "$SERVICE_ID" --commit "$GITHUB_SHA" || exit 1
```

#### `aw3 falcyon sbom`

Falcyon's saved verdicts for the npm and PyPI packages in a deployment's SBOM.

```bash
aw3 falcyon sbom <deploymentId> [--json]
```

---

### `aw3 preview`

Manage ephemeral preview environments for branches and pull requests.

#### `aw3 preview list`

```bash
aw3 preview list [--project <id>] [--limit <n>] [--json]
```

**Output:**

```
ID          NAME / BRANCH   STATUS    URL                          CREATED
prev-abc    feat/auth       RUNNING   https://prev-abc.aw3.app     2026-03-01 10:00
prev-xyz    fix/header      RUNNING   https://prev-xyz.aw3.app     2026-02-28 16:30
```

#### `aw3 preview get`

```bash
aw3 preview get <id> [--json]
```

#### `aw3 preview create`

```
aw3 preview create [options]

Options:
  --service <id>   Service to deploy (required)
  --branch <branch> Source branch (default: current git branch)
  --name <name>    Custom preview name (auto-generated if omitted)
  --commit <sha>   Specific commit SHA
  --ttl <hours>    Auto-delete after N hours (default: 72)
```

```bash
aw3 preview create --service svc-abc123 --branch feat/new-checkout --ttl 48
```

#### `aw3 preview delete`

Destroys the preview environment (marks it destroyed):

```bash
aw3 preview delete <id>
```

---

### `aw3 dev`

Start a local cloud emulator for development against a simulated AW3 environment.

```
aw3 dev [options]

Options:
  --provider <name>      Mock provider backend: aws | gcp | azure | digitalocean
                         (default: aws)
  --port <n>             API proxy port (default: 3100)
  --generate-compose     Generate a docker-compose.dev.yml and exit
```

**What it starts:**
- Fastify API proxy on `--port` (default 3100)
- MinIO for S3-compatible object storage (port 9000)
- Redis on port 6379
- PostgreSQL on port 5432
- Provider mock endpoints

The command writes a `.env.local` file in the current directory with connection strings for all services.

```bash
# Start local emulator with AWS mock
aw3 dev --provider aws

# Generate docker-compose.dev.yml for CI environments
aw3 dev --generate-compose > docker-compose.dev.yml
```

---

### `aw3 debug`

Interactive TUI for troubleshooting a service.

```
aw3 debug <service> [options]

Arguments:
  <service>   Service ID or name

Options:
  --metrics        Show resource metrics and exit
  --logs           Tail recent logs and exit
  --health         Show health check results and exit
  --exec <cmd>     Run a command in the service container and exit
  --json           Output as JSON (non-interactive mode only)
```

**Interactive menu** (no flags):

```bash
aw3 debug svc-abc123
```

```
AW3 Debug — svc-abc123

[1] Tail logs
[2] Health checks
[3] Exec into container
[4] Resource metrics
[5] Deployment history
[6] Active policies
[7] Full summary

> _
```

**Non-interactive examples:**

```bash
# Show current metrics
aw3 debug svc-abc123 --metrics

# Run a health check
aw3 debug svc-abc123 --health

# Execute a command in the service container
aw3 debug svc-abc123 --exec "node -e 'console.log(process.env)'"
```

---

### `aw3 completion`

Generate shell completion scripts.

```
aw3 completion [shell] [options]

Arguments:
  shell   Target shell: bash | zsh | fish (auto-detects if omitted)

Options:
  install   Install completion to shell rc file automatically
```

**Manual setup:**

```bash
# Bash
aw3 completion bash >> ~/.bash_completion
source ~/.bash_completion

# Zsh
aw3 completion zsh >> ~/.zshrc
source ~/.zshrc

# Fish
aw3 completion fish > ~/.config/fish/completions/aw3.fish
```

**Auto-install** (detects shell from `$SHELL`):

```bash
aw3 completion install
```

---

## Natural Language Mode

Any argument that doesn't match a known command is treated as a natural language deployment intent and sent to the AW3 AI intent API (powered by Claude).

```bash
aw3 "deploy the worker service to production"
aw3 "scale the api service to 3 replicas in us-east-1"
aw3 "roll back to yesterday's deploy"
aw3 "show me services with high error rates"
```

The AI parses the intent and returns a structured execution plan. Plans are executed immediately unless the `--execute` flag is absent (some intents are dry-run only).

Output example:

```
[AW3] Natural language mode: "deploy main to production with canary"
[AW3] Sending to AI intent API...

AI Intent Analysis:
──────────────────────────────────────────────────
Execution plan:
  Action:    deploy
  Service:   svc-api
  Env:       production
  Strategy:  canary
  Canary:    5%

Plan: Deploy main branch to production environment using canary strategy at 5%.

Deployment started: dep-xyz789
Track with: aw3 status --service svc-api
```

---

## CI/CD Usage

### GitHub Actions

```yaml
name: Deploy
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Deploy to production
        env:
          AW3_TOKEN: ${{ secrets.AW3_TOKEN }}
          AW3_URL: https://app.aw3.host/api
        run: |
          npm install -g @aw3/cli
          aw3 deploy --service ${{ vars.SERVICE_ID }} \
            --commit ${{ github.sha }} \
            --message "${{ github.event.head_commit.message }}" \
            --strategy canary

      - name: Advance canary
        env:
          AW3_TOKEN: ${{ secrets.AW3_TOKEN }}
        run: |
          sleep 60
          aw3 traffic canary-advance --service ${{ vars.SERVICE_ID }}
```

### GitLab CI

```yaml
deploy:
  stage: deploy
  script:
    - npm install -g @aw3/cli
    - aw3 deploy --service $SERVICE_ID --commit $CI_COMMIT_SHA
  environment:
    name: production
  variables:
    AW3_TOKEN: $AW3_TOKEN
  only:
    - main
```

### Pipeline-driven releases

Use `aw3 pipelines` to trigger and gate multi-stage release pipelines:

```yaml
- name: Run release pipeline
  env:
    AW3_TOKEN: ${{ secrets.AW3_TOKEN }}
  run: |
    npm install -g @aw3/cli
    RUN_ID=$(aw3 pipelines run ${{ vars.PIPELINE_ID }} \
      --commit ${{ github.sha }} \
      --branch main \
      --json | jq -r '.id')
    echo "Pipeline run: $RUN_ID"
```

### JSON output for scripting

All commands support `--json` for machine-readable output:

```bash
# Get the deployment ID from a fresh deploy
DEPLOY_ID=$(aw3 deploy --service svc-abc123 --json | jq -r '.deployment.id')

# Poll until running
while [ "$(aw3 status --service svc-abc123 --json | jq -r '.data[0].status')" != "RUNNING" ]; do
  sleep 5
done

# Check costs in JSON
aw3 costs summary --from 2026-01-01 --json | jq '.totalAmount'

# List open incidents
aw3 incidents list --status open --json | jq '.data[].title'

# Verify audit log integrity
aw3 audit verify --json | jq '.valid'

# Check for drift
aw3 drift list --json | jq '.summary.totalDrifted'
```

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `AW3_TOKEN` | API authentication token |
| `AW3_URL` | API base URL (default: `https://app.aw3.host/api`) |

---

## Related Packages

- **[@aw3/sdk](../sdk/README.md)** — TypeScript/JavaScript SDK for programmatic access
- **[Grafana Datasource Plugin](../grafana-datasource/README.md)** — Native Grafana plugin for AW3 metrics
- **[VS Code Extension](../vscode-extension/README.md)** — IDE integration
- **[Backstage Plugin](../backstage-plugin/README.md)** — Service catalog integration

---

## License

MIT
