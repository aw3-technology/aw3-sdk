/**
 * aw3 debug <service> — Interactive troubleshooting TUI
 *
 * Opens an interactive menu for diagnosing service issues:
 *   [L] Tail logs         - Stream recent and live logs
 *   [H] Health checks     - Show all health check results
 *   [E] Exec into container - Run a command via provider API
 *   [M] Show metrics      - CPU, memory, request rate
 *   [R] Recent deployments - Last 10 deployments + status
 *   [P] Policy evaluation - Check deploy policies
 *   [S] Summary           - All-in-one diagnostic snapshot
 *   [Q] Quit
 *
 * Examples:
 *   aw3 debug my-service
 *   aw3 debug my-service --metrics
 *   aw3 debug my-service --exec "ls /app"
 */

import type { Command } from 'commander';
import readline from 'readline';
import { rawRequest } from '../lib/client.js';
import type { AW3Config } from '../lib/config.js';

/** Minimal HTTP surface used below (the SDK client has no generic get/post). */
type Api = {
  get: (path: string) => Promise<any>;
  post: (path: string, body?: unknown) => Promise<any>;
};

type DebugOptions = {
  metrics?: boolean;
  logs?: boolean;
  health?: boolean;
  exec?: string;
  token?: string;
  url?: string;
};

const MENU = `
┌─────────────────────────────────────────────────────┐
│  AW3 Debug Mode                                     │
├─────────────────────────────────────────────────────┤
│  [L] Tail logs              [M] Show metrics        │
│  [H] Health checks          [R] Recent deployments  │
│  [E] Exec into container    [P] Policy evaluation   │
│  [S] Full summary snapshot                          │
│  [Q] Quit                                           │
└─────────────────────────────────────────────────────┘
Enter option: `;

export function registerDebug(program: Command): void {
  program
    .command('debug <service>')
    .description(
      'Interactive troubleshooting TUI for a service\n\n' +
      'Menu options:\n' +
      '  [L] Tail logs             - Stream recent and live logs\n' +
      '  [H] Health checks         - Show all health check results\n' +
      '  [E] Exec into container   - Run a command in the container\n' +
      '  [M] Show metrics          - CPU, memory, request rate\n' +
      '  [R] Recent deployments    - Last 10 deployments\n' +
      '  [P] Policy evaluation     - Check deploy policies\n' +
      '  [S] Full summary snapshot - All diagnostics at once\n\n' +
      'Examples:\n' +
      '  aw3 debug my-service\n' +
      '  aw3 debug my-service --metrics\n' +
      '  aw3 debug my-service --exec "ls /app/src"\n' +
      '  aw3 debug my-service --health',
    )
    .option('--metrics', 'Show metrics and exit (non-interactive)')
    .option('--logs', 'Tail logs and exit (non-interactive)')
    .option('--health', 'Show health checks and exit (non-interactive)')
    .option('--exec <cmd>', 'Execute a command in the container and exit')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>', 'API base URL (overrides config/env)')
    .action(async (serviceId: string, opts: DebugOptions) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url) overrides.baseUrl = opts.url;

      const client: Api = {
        get:  (path) => rawRequest<any>('GET', path, overrides),
        post: (path, body) => rawRequest<any>('POST', path, overrides, body ?? {}),
      };

      // Non-interactive modes
      if (opts.metrics) {
        await showMetrics(client, serviceId);
        return;
      }
      if (opts.health) {
        await showHealth(client, serviceId);
        return;
      }
      if (opts.exec) {
        await execCommand(client, serviceId, opts.exec);
        return;
      }
      if (opts.logs) {
        await tailLogs(client, serviceId);
        return;
      }

      // Interactive TUI
      await runInteractiveTUI(client, serviceId);
    });
}

async function runInteractiveTUI(client: Api, serviceId: string): Promise<void> {
  console.clear();
  console.log(`AW3 Debug Session — Service: ${serviceId}`);
  console.log('─'.repeat(55));

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.setPrompt(MENU);

  // Disable echoing for single-keypress
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
  }

  const prompt = () => {
    process.stdout.write(MENU);
  };

  process.stdin.resume();
  process.stdin.setEncoding('utf8');

  prompt();

  process.stdin.on('data', async (key: string) => {
    const k = key.toLowerCase().trim();
    console.log(''); // newline after key press

    switch (k) {
      case 'l':
        await tailLogs(client, serviceId);
        break;
      case 'h':
        await showHealth(client, serviceId);
        break;
      case 'e':
        await promptAndExec(client, serviceId, rl);
        break;
      case 'm':
        await showMetrics(client, serviceId);
        break;
      case 'r':
        await showRecentDeployments(client, serviceId);
        break;
      case 'p':
        await showPolicyEvaluation(client, serviceId);
        break;
      case 's':
        await showFullSummary(client, serviceId);
        break;
      case 'q':
      case '\x03': // Ctrl+C
        console.log('Exiting debug session.');
        rl.close();
        process.exit(0);
        break;
      default:
        console.log(`Unknown option: ${key.trim()}`);
        break;
    }

    prompt();
  });
}

async function tailLogs(client: Api, serviceId: string): Promise<void> {
  console.log(`\nFetching logs for ${serviceId}...\n`);
  try {
    // No per-service log route: the debug summary carries the tail of the latest build log.
    const result = await client.get(`/debug/${serviceId}/summary`);
    const logs = result.logs ?? [];
    if (Array.isArray(logs) && logs.length === 0) console.log('(no stored deployment logs)');
    if (Array.isArray(logs)) {
      for (const log of logs) {
        const ts = log.timestamp ? new Date(log.timestamp).toISOString() : '';
        console.log(`${ts}  ${typeof log.message === 'string' ? log.message : JSON.stringify(log)}`);
      }
    } else {
      console.log(JSON.stringify(result, null, 2));
    }
    console.log('');
  } catch (err: any) {
    console.error(`Failed to fetch logs: ${err.message}`);
  }
}

async function showHealth(client: Api, serviceId: string): Promise<void> {
  console.log(`\nHealth checks for ${serviceId}...\n`);
  try {
    const result = await client.get(`/debug/${serviceId}/summary`);
    const health = result.health ?? result.healthChecks ?? [];
    console.log('Health Check Results:');
    console.log('─'.repeat(50));
    if (Array.isArray(health)) {
      if (health.length === 0) console.log('  (no health checks recorded)');
      for (const h of health) {
        const status = h.status === 'healthy' ? '✓' : h.status === 'degraded' ? '~' : '✗';
        const when = h.checkedAt ? new Date(h.checkedAt).toLocaleString() : '';
        console.log(`  ${status} target ${String(h.providerTargetId ?? '?').slice(0, 8)}: ${h.status} (${h.latencyMs ?? '?'}ms${h.statusCode ? `, HTTP ${h.statusCode}` : ''}) ${when}`);
      }
    } else {
      console.log(JSON.stringify(health, null, 2));
    }
    console.log('');
  } catch (err: any) {
    console.error(`Failed to fetch health: ${err.message}`);
  }
}

async function showMetrics(client: Api, serviceId: string): Promise<void> {
  console.log(`\nMetrics for ${serviceId}...\n`);
  try {
    const result = await client.get(`/debug/${serviceId}/metrics`);
    const metrics = result.metrics ?? result;
    console.log('Current Metrics:');
    console.log('─'.repeat(50));
    console.log(`  CPU Usage:       ${metrics.cpuPercent ?? 'N/A'}%`);
    console.log(`  Memory:          ${metrics.memoryMb ?? 'N/A'} MB`);
    console.log(`  Req/sec:         ${metrics.requestsPerSecond ?? 'N/A'}`);
    console.log(`  Error Rate:      ${metrics.errorRate ?? 'N/A'}%`);
    console.log(`  P50 latency:     ${metrics.p50LatencyMs ?? 'N/A'}ms`);
    console.log(`  P99 latency:     ${metrics.p99LatencyMs ?? 'N/A'}ms`);
    if (metrics.raw) {
      console.log('\nRaw metrics:');
      console.log(JSON.stringify(metrics.raw, null, 2));
    }
    console.log('');
  } catch (err: any) {
    console.error(`Failed to fetch metrics: ${err.message}`);
  }
}

async function showRecentDeployments(client: Api, serviceId: string): Promise<void> {
  console.log(`\nRecent deployments for ${serviceId}...\n`);
  try {
    const result = await client.get(`/deployments?serviceId=${encodeURIComponent(serviceId)}&limit=10`);
    const deployments = result.deployments ?? result.data ?? [];
    console.log('Recent Deployments:');
    console.log('─'.repeat(70));
    const header = 'ID'.padEnd(12) + 'Status'.padEnd(14) + 'Commit'.padEnd(22) + 'Created';
    console.log(header);
    console.log('─'.repeat(70));
    for (const d of deployments.slice(0, 10)) {
      const id = (d.id ?? '?').slice(0, 8);
      const status = (d.status ?? '?').padEnd(12);
      const branch = (d.commitSha ?? '—').slice(0, 8).padEnd(20);
      const created = d.createdAt ? new Date(d.createdAt).toLocaleString() : '?';
      console.log(`  ${id}    ${status}  ${branch}  ${created}`);
    }
    console.log('');
  } catch (err: any) {
    console.error(`Failed to fetch deployments: ${err.message}`);
  }
}

async function showPolicyEvaluation(client: Api, serviceId: string): Promise<void> {
  console.log(`\nPolicy evaluation for ${serviceId}...\n`);
  try {
    // POST /policies/evaluate needs the provider + region being deployed to; use the
    // service's active provider target from the debug summary.
    const summary = await client.get(`/debug/${serviceId}/summary`);
    const provider = summary.provider?.providerAccount?.provider;
    const region = summary.provider?.region;
    if (!provider || !region) {
      console.log('No active provider target for this service — nothing to evaluate.');
      console.log('');
      return;
    }
    const result = await client.post('/policies/evaluate', { serviceId, provider, region });
    console.log('Policy Evaluation Result:');
    console.log('─'.repeat(50));
    console.log(`  Target:   ${provider} / ${region}`);
    console.log(`  Decision: ${result.allowed ? 'ALLOW' : 'DENY'}`);
    const violations = result.violations ?? [];
    if (violations.length > 0) {
      console.log('  Violations:');
      for (const v of violations) {
        console.log(`    - ${typeof v === 'string' ? v : v.message ?? v.rule ?? JSON.stringify(v)}`);
      }
    }
    if (result.message) console.log(`  ${result.message}`);
    console.log('');
  } catch (err: any) {
    console.error(`Failed to evaluate policies: ${err.message}`);
  }
}

async function showFullSummary(client: Api, serviceId: string): Promise<void> {
  console.log(`\nFull diagnostic summary for ${serviceId}...\n`);
  try {
    const result = await client.get(`/debug/${serviceId}/summary`);
    console.log('Service Summary:');
    console.log('─'.repeat(60));
    console.log(JSON.stringify(result, null, 2));
    console.log('');
  } catch (err: any) {
    console.error(`Failed to fetch summary: ${err.message}`);
  }
}

async function execCommand(client: Api, serviceId: string, command: string): Promise<void> {
  console.log(`\nExecuting: ${command}\n`);
  try {
    const result = await client.post(`/debug/${serviceId}/exec`, { command });
    console.log('Output:');
    console.log('─'.repeat(50));
    console.log(result.output ?? result.stdout ?? JSON.stringify(result, null, 2));
    if (result.stderr) {
      console.log('\nStderr:');
      console.log(result.stderr);
    }
    console.log(`\nExit code: ${result.exitCode ?? 0}`);
    console.log('');
  } catch (err: any) {
    console.error(`Failed to exec: ${err.message}`);
  }
}

async function promptAndExec(client: Api, serviceId: string, rl: readline.Interface): Promise<void> {
  return new Promise((resolve) => {
    rl.question('\nCommand to execute: ', async (cmd) => {
      await execCommand(client, serviceId, cmd);
      resolve();
    });
  });
}
