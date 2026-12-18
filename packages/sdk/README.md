# @aw3/sdk — AW3 JavaScript/TypeScript SDK

The official TypeScript client for the [AW3](https://aw3.host) multi-cloud deployment control plane. Manages deployments, traffic routing, secrets, costs, and provider accounts across 31 cloud providers.

## Installation

```bash
npm install @aw3/sdk
# or
pnpm add @aw3/sdk
```

## Quick Start

```typescript
import { AW3Client } from '@aw3/sdk';

const client = new AW3Client({
  baseUrl: 'https://app.aw3.host/api', // or your self-hosted endpoint
  token: process.env.AW3_API_TOKEN!,
});

// Trigger a deployment
const result = await client.deployments.deploy('svc-abc123', {
  commitSha: 'a1b2c3d',
  strategy: 'canary',
  canaryPercent: 5,
});

console.log(result.deployment.id, result.deployment.status);
```

---

## Authentication

The SDK authenticates with a **Bearer token** sent in the `Authorization` header on every request. Generate an API token from the AW3 dashboard under **Settings > API Tokens** or via the CLI:

```bash
aw3 login
aw3 tokens create --name "ci-pipeline" --expires 90d
```

```typescript
const client = new AW3Client({
  baseUrl: 'https://app.aw3.host/api',
  token: process.env.AW3_API_TOKEN!, // never hard-code tokens
  timeoutMs: 30_000, // optional — default 30s
  maxRetries: 3,     // optional — retries on 5xx and network errors with exponential backoff
});
```

---

## Deployments

All deployment operations live under `client.deployments`.

### `deploy(serviceId, options?)`

Trigger a new deployment for a service.

```typescript
const result = await client.deployments.deploy('svc-abc123', {
  commitSha: 'a1b2c3d',           // optional git SHA to associate
  commitMessage: 'fix: auth bug', // optional for audit trail
  strategy: 'standard',           // 'standard' | 'blue-green' | 'canary'
  canaryPercent: 5,               // only for 'canary' strategy
  targetId: 'tgt-xyz789',        // pin to a specific provider target
  branch: 'main',                 // override the auto-deploy branch
});

console.log(result.deployment.id);    // 'dep-...'
console.log(result.deployment.status); // 'PENDING' | 'BUILDING' | 'DEPLOYING' | 'RUNNING' | 'FAILED'
```

### `get(deploymentId)`

Fetch a single deployment by ID.

```typescript
const deployment = await client.deployments.get('dep-abc123');
```

### `list(options?)`

List deployments with cursor-based pagination and optional filtering.

```typescript
const page = await client.deployments.list({
  serviceId: 'svc-abc123', // filter to one service
  limit: 25,
  cursor: page.nextCursor, // pass cursor from previous page for pagination
});

console.log(page.data);      // Deployment[]
console.log(page.hasMore);   // boolean
console.log(page.nextCursor);
```

### `rollback(deploymentId, targetDeploymentId?)`

Roll back to the most recent successful deployment, or to a specific prior deployment.

```typescript
// Roll back to the immediately prior successful deployment
await client.deployments.rollback('dep-current');

// Roll back to a specific earlier deployment
await client.deployments.rollback('dep-current', 'dep-previous-known-good');
```

### `getLogs(deploymentId)`

Fetch the stored build/deploy log for a completed deployment.

```typescript
const { logs, status } = await client.deployments.getLogs('dep-abc123');
console.log(logs); // full build log as a string
```

### `streamLogs(deploymentId, onLog, signal?)`

Stream live deployment logs using Server-Sent Events (SSE). Falls back to polling if the runtime does not support `EventSource`.

```typescript
const controller = new AbortController();

await client.deployments.streamLogs(
  'dep-abc123',
  (entry) => {
    console.log(`[${entry.level}] ${entry.timestamp} — ${entry.message}`);
  },
  controller.signal,
);

// To stop streaming:
controller.abort();
```

### `getDiff(environmentId, incomingKeys)`

Compare secret keys between an environment and an incoming set. Values are never exposed — only key presence is checked.

```typescript
const diff = await client.deployments.getDiff('env-abc123', ['DATABASE_URL', 'STRIPE_KEY', 'NEW_KEY']);

console.log(diff.added);     // ['NEW_KEY']
console.log(diff.removed);   // ['OLD_KEY']
console.log(diff.unchanged); // ['DATABASE_URL', 'STRIPE_KEY']
```

### `deployWithIntent(serviceId, intent)`

Use natural language to trigger a deployment. AW3 uses Claude to interpret the intent and select the appropriate provider, region, and strategy.

```typescript
const result = await client.deployments.deployWithIntent(
  'svc-abc123',
  'Deploy to the cheapest GPU region in Europe with a canary rollout',
);
```

---

## Recommendations

AI-powered cost, performance, reliability, and security recommendations live under `client.deployments`.

### `listRecommendations(projectId?)`

```typescript
const recs = await client.deployments.listRecommendations('proj-abc123');

for (const rec of recs.data) {
  console.log(`[${rec.impact}] ${rec.title} — saves $${rec.estimatedSavings}/mo`);
}
```

### `generateRecommendations(projectId)`

Trigger a fresh AI analysis for a project.

```typescript
const recs = await client.deployments.generateRecommendations('proj-abc123');
```

### `applyRecommendation(id)` / `dismissRecommendation(id)`

```typescript
await client.deployments.applyRecommendation('rec-abc123');
await client.deployments.dismissRecommendation('rec-xyz789');
```

---

## Services

Orgs, projects, environments, services, health checks, and domains are all under `client.services`.

### Orgs

```typescript
const orgs = await client.services.listOrgs({ limit: 10 });
const org  = await client.services.getOrg('org-abc123');
```

### Projects

```typescript
const projects = await client.services.listProjects({ orgId: 'org-abc123', limit: 20 });
const project  = await client.services.getProject('proj-abc123');

const newProject = await client.services.createProject({
  orgId: 'org-abc123',
  name: 'my-api',
  description: 'Core API service',
  repoUrl: 'https://github.com/acme/my-api',
  defaultBranch: 'main',
});

await client.services.deleteProject('proj-abc123');
```

### Environments

```typescript
const envs = await client.services.listEnvironments('proj-abc123');
const env  = await client.services.getEnvironment('env-abc123');
```

### Services

```typescript
// List services in an environment
const services = await client.services.list('env-abc123');

// Get a single service
const service = await client.services.get('svc-abc123');
```

### Health Checks

```typescript
const checks = await client.services.listHealthChecks('svc-abc123', { limit: 50 });

for (const check of checks.data) {
  console.log(`${check.status} — ${check.latencyMs}ms @ ${check.checkedAt}`);
}
```

### Domains

```typescript
// List all domains
const domains = await client.services.listDomains();

// Add a custom domain
const domain = await client.services.createDomain({
  hostname: 'api.example.com',
  serviceId: 'svc-abc123',
});

// Verify DNS
const verification = await client.services.checkDnsVerification(domain.id);
console.log(verification.txtRecord, verification.verified);

// Provision SSL
await client.services.provisionSsl(domain.id);

// List domains expiring within 30 days
const expiring = await client.services.getExpiringDomains();

// Remove a domain
await client.services.deleteDomain(domain.id);
```

---

## Providers

Manage cloud provider accounts under `client.providers`.

### `list(options?)` / `get(id)`

```typescript
const providers = await client.providers.list({ limit: 50 });
const provider  = await client.providers.get('acct-abc123');
```

### `create(options)`

Register a new cloud provider. Credentials are encrypted at rest with AES-256-GCM.

```typescript
const account = await client.providers.create({
  provider: 'aws',
  displayName: 'AWS Production',
  credentials: JSON.stringify({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: 'us-east-1',
  }),
  tags: { env: 'production', team: 'platform' },
});
```

Supported `provider` values: `vercel`, `aws`, `gcp`, `azure`, `cloudflare`, `railway`, `digitalocean`, `kubernetes`, `flyio`, `render`, `netlify`, `supabase`, `planetscale`, `hetzner`, `equinix`, `linode`, `coreweave`, `runpod`, `ovh`, `modal`, `deno`, `fastly`, `oci`, `pnap`, `latitude`, `neon`, `turso`, `upstash`, `cloudflared1`, `fermyon`, `wasmcloud`.

### `delete(id)`

```typescript
await client.providers.delete('acct-abc123');
```

### `checkHealth(id)` / `getBulkHealth()`

```typescript
// Single provider on-demand health check
const health = await client.providers.checkHealth('acct-abc123');
console.log(health.status, health.message);

// All providers at once
const allHealth = await client.providers.getBulkHealth();
```

---

## Secrets

Environment secrets are managed under `client.secrets`. Secret values are **never returned** by the API — only keys.

### `list(environmentId)`

```typescript
const secrets = await client.secrets.list('env-abc123');
// secrets.data is Secret[] — each item has key, id, createdAt but no value
```

### `create(environmentId, options)`

Creates or overwrites an existing secret key.

```typescript
const secret = await client.secrets.create('env-abc123', {
  key: 'DATABASE_URL',
  value: 'postgres://user:pass@host:5432/db',
});
```

### `delete(id)`

```typescript
await client.secrets.delete('sec-abc123');
```

---

## Traffic Management

Blue/green deployments, canary rollouts, weighted routing, and geo-routing are under `client.traffic`.

### `getStatus(serviceId)`

```typescript
const status = await client.traffic.getStatus('svc-abc123');

console.log(status.strategy);     // 'standard' | 'blue-green' | 'canary'
console.log(status.canaryPercent); // e.g. 10
console.log(status.weights);       // TrafficWeight[]
```

### `setWeights(serviceId, weights)`

Set arbitrary traffic weights across provider targets. Weights must sum to 100.

```typescript
await client.traffic.setWeights('svc-abc123', {
  'tgt-us-east': 70,
  'tgt-eu-west': 30,
});
```

### Blue/Green Deployments

```typescript
// 1. Start a blue/green deployment — green target is deployed, blue keeps 100% traffic
await client.traffic.startBlueGreen({
  serviceId: 'svc-abc123',
  greenTargetId: 'tgt-green',
  commitSha: 'a1b2c3d',
});

// 2. After validation, promote green to 100% traffic
await client.traffic.promoteBlueGreen('svc-abc123');
```

### Canary Deployments

```typescript
// 1. Start canary at 5% traffic
await client.traffic.startCanary({
  serviceId: 'svc-abc123',
  canaryTargetId: 'tgt-canary',
  stableTargetId: 'tgt-stable',
  initialWeight: 5,
});

// 2. Advance through ramp steps: 1 → 5 → 10 → 25 → 50 → 100
await client.traffic.advanceCanary('svc-abc123');

// 3a. If metrics look good, keep advancing until 100%
await client.traffic.advanceCanary('svc-abc123');

// 3b. Or roll back canary to 0% if issues are detected
await client.traffic.rollbackCanary('svc-abc123');
```

### Geo-Routing

```typescript
await client.traffic.setGeoRouting('svc-abc123', [
  { region: 'us', targetId: 'tgt-us-east', geoPrefix: 'us' },
  { region: 'eu', targetId: 'tgt-eu-west', geoPrefix: 'eu' },
  { region: 'ap', targetId: 'tgt-ap-south', geoPrefix: 'ap' },
]);
```

---

## Cost Data

Cloud cost summary and breakdown are under `client.costs`.

### `getSummary(options?)`

```typescript
const summary = await client.costs.getSummary({
  from: '2026-01-01',
  to: '2026-01-31',
  serviceId: 'svc-abc123', // optional — filter to one service
});

console.log(summary.totalAmount);         // e.g. 1234.56
console.log(summary.byProvider.aws);      // cost for AWS
console.log(summary.byCategory.compute);  // cost breakdown by category
```

### `getBreakdown(options?)`

```typescript
const breakdown = await client.costs.getBreakdown({
  groupBy: 'provider', // 'provider' | 'category' | 'service' | 'region'
  from: '2026-01-01',
  to: '2026-01-31',
});

for (const row of breakdown.rows) {
  console.log(`${row.value}: $${row.amount} (${row.pct.toFixed(1)}%)`);
}
```

---

## Falcyon Source Checks

[Falcyon](https://falcyon.com) scores a repository's source code for security risk (0–100: 85+ `clear`, 65+ `review`, 40+ `risky`, below 40 `dangerous`). The checks are under `client.falcyon`.

### `getServiceScore(serviceId)`

The latest public score of the service's repository. Read-only — it never starts a scan.

```typescript
const score = await client.falcyon.getServiceScore('svc-abc123');

if (score.status === 'scanned') console.log(score.score, score.verdict, score.reportUrl);
else if (score.status === 'not_scanned') console.log('Scan it at', score.scanUrl);
else console.log('Unavailable:', score.reason);
```

### `scanService(serviceId, options?)`

Scans the repository now (member role) and waits up to ~20 s. Without `commitSha` the latest deployed commit is scanned, or the default branch.

```typescript
const scan = await client.falcyon.scanService('svc-abc123', { commitSha: 'a1b2c3d' });

if (scan.status === 'done') {
  console.log(scan.score, scan.verdict, scan.highestSeverity);
  for (const f of scan.topFindings) console.log(`${f.severity}: ${f.title} (x${f.count})`);
} else if (scan.code === 'still_running') {
  // retry later
} else {
  console.log('Unavailable:', scan.reason);
}
```

### `checkSbom(deploymentId)`

Falcyon's saved scores for the npm and PyPI packages in a deployment's SBOM. Throws an `AW3Error` with status 503 when the integration is turned off.

```typescript
const sbom = await client.falcyon.checkSbom('dep-xyz789');
console.log(`${sbom.flagged} risky/dangerous packages`);
for (const p of sbom.results.filter((r) => r.scanned)) console.log(p.name, p.version, p.verdict);
```

### The `falcyon-score` policy constraint

Block deploys whose commit Falcyon scores below a threshold by adding a `FalcyonScoreConstraint` to a policy's `constraints`:

```typescript
import type { FalcyonScoreConstraint } from '@aw3/sdk';

const rule: FalcyonScoreConstraint = {
  type: 'falcyon-score',
  minScore: 65,          // 0–100, default 40
  failOn: 'critical',    // 'critical' | 'high' | 'medium' | 'low' | 'never' (default)
  onUnavailable: 'block' // or 'allow' — default 'block'
};
```

---

## TypeScript Types

All types are re-exported from the package root:

```typescript
import type {
  AW3ClientOptions,
  AW3ErrorCode,
  BlueGreenOptions,
  CanaryOptions,
  CloudProvider,
  CostBreakdown,
  CostRecord,
  CostSummary,
  CreateDomainOptions,
  CreateProviderOptions,
  CreateSecretOptions,
  Deployment,
  DeploymentStatus,
  DeploymentStrategy,
  DeployOptions,
  DeployResult,
  Domain,
  DomainVerification,
  Environment,
  FalcyonSbomCheck,
  FalcyonScanResult,
  FalcyonScoreConstraint,
  FalcyonServiceScore,
  HealthCheck,
  HealthStatus,
  LogEntry,
  Org,
  OrgPlan,
  PaginatedResult,
  Project,
  ProviderAccount,
  ProviderStatus,
  ProviderTarget,
  Recommendation,
  RecommendationImpact,
  RecommendationStatus,
  Secret,
  Service,
  SslStatus,
  TrafficStatus,
  TrafficWeight,
} from '@aw3/sdk';
```

### Key type definitions

```typescript
type DeploymentStatus =
  | 'PENDING' | 'BUILDING' | 'DEPLOYING'
  | 'RUNNING' | 'FAILED' | 'CANCELLED' | 'ROLLED_BACK';

type DeploymentStrategy = 'standard' | 'blue-green' | 'canary';

type RecommendationImpact = 'low' | 'medium' | 'high' | 'critical';

type AW3ErrorCode =
  | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND'
  | 'VALIDATION_ERROR' | 'CONFLICT' | 'RATE_LIMITED'
  | 'SERVER_ERROR' | 'NETWORK_ERROR' | 'TIMEOUT';
```

---

## Error Handling

The SDK throws `AW3Error` for all API and network failures. `AW3Error` extends `Error` and includes a typed `code` property and the HTTP `status` code.

```typescript
import { AW3Client, AW3Error } from '@aw3/sdk';

const client = new AW3Client({ baseUrl: '...', token: '...' });

try {
  const result = await client.deployments.deploy('svc-abc123');
} catch (err) {
  if (err instanceof AW3Error) {
    switch (err.code) {
      case 'NOT_FOUND':
        console.error('Service not found');
        break;
      case 'UNAUTHORIZED':
        console.error('Invalid or expired API token');
        break;
      case 'RATE_LIMITED':
        console.error('Rate limit exceeded — back off and retry');
        break;
      case 'TIMEOUT':
        console.error('Request timed out');
        break;
      default:
        console.error(`API error ${err.status}: ${err.message}`);
    }
  } else {
    throw err; // re-throw unexpected errors
  }
}
```

The client automatically retries `5xx` errors and network failures up to `maxRetries` times (default: 3) with exponential backoff. Client errors (`4xx`) are never retried.

---

## Pagination

All list methods that return `PaginatedResult<T>` support cursor-based pagination:

```typescript
let cursor: string | undefined;

do {
  const page = await client.deployments.list({ limit: 50, cursor });

  for (const deployment of page.data) {
    // process deployment
  }

  cursor = page.nextCursor;
} while (cursor);
```

---

## CI/CD Example

```typescript
import { AW3Client, AW3Error } from '@aw3/sdk';

const client = new AW3Client({
  baseUrl: process.env.AW3_BASE_URL ?? 'https://app.aw3.host/api',
  token: process.env.AW3_API_TOKEN!,
});

async function deploy() {
  // 1. Check for secret key drift before deploying
  const diff = await client.deployments.getDiff('env-prod', [
    'DATABASE_URL', 'STRIPE_SECRET_KEY', 'REDIS_URL',
  ]);

  if (diff.added.length > 0) {
    console.warn('New secrets required:', diff.added);
  }

  // 2. Start a canary deployment at 5%
  const { deployment } = await client.deployments.deploy('svc-abc123', {
    commitSha: process.env.GITHUB_SHA,
    strategy: 'canary',
    canaryPercent: 5,
  });

  // 3. Stream logs until deployment completes
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10 * 60 * 1000); // 10 min timeout

  try {
    await client.deployments.streamLogs(
      deployment.id,
      (entry) => process.stdout.write(`${entry.message}\n`),
      controller.signal,
    );
  } finally {
    clearTimeout(timer);
  }

  // 4. Advance canary traffic through ramp steps
  for (const step of [10, 25, 50, 100]) {
    await new Promise((r) => setTimeout(r, 30_000)); // wait 30s between steps
    await client.traffic.advanceCanary('svc-abc123');
    console.log(`Canary advanced to ${step}%`);
  }
}

deploy().catch(async (err) => {
  if (err instanceof AW3Error) {
    console.error('Deployment failed:', err.message);
    // Roll back canary on failure
    await client.traffic.rollbackCanary('svc-abc123').catch(() => {});
  }
  process.exit(1);
});
```

---

## License

MIT
