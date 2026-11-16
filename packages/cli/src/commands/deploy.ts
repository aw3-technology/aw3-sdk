import type { Command } from 'commander';
import type { AW3Config } from '../lib/config.js';
import { buildClient } from '../lib/client.js';
import { spin, c, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';

const TERMINAL = new Set(['RUNNING', 'FAILED', 'CANCELLED', 'ROLLED_BACK', 'COMPLETED', 'SUCCESS']);
const POLL_MS = 2_000;
const MAX_POLL_MS = 30 * 60 * 1_000;
const MAX_CONSECUTIVE_ERRORS = 10;

function sleep(ms: number): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

export function registerDeploy(program: Command): void {
  program
    .command('deploy')
    .description('Trigger a deployment for a service')
    .requiredOption('--service <serviceId>', 'Service ID to deploy')
    .option('--commit <sha>',    'Git commit SHA')
    .option('--message <msg>',   'Commit message')
    .option('--branch <branch>', 'Branch to deploy')
    .option('--strategy <s>',    'Deployment strategy: standard | blue-green | canary', 'standard')
    .option('--intent <text>',   'Natural language deployment intent (uses AI resolver)')
    .option('--token <token>',   'API token (overrides config/env)')
    .option('--url <url>',       'API base URL (overrides config/env)')
    .option('--json',            'Output raw JSON')
    .action(async (opts: {
      service: string;
      commit?: string;
      message?: string;
      branch?: string;
      strategy?: string;
      intent?: string;
      token?: string;
      url?: string;
      json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      let client: ReturnType<typeof buildClient>;
      try {
        client = buildClient(overrides);
      } catch (err) {
        bail((err as Error).message);
      }

      const s = opts.json ? null : spin(
        opts.intent
          ? `Resolving intent: "${opts.intent}"`
          : `Triggering deployment for ${c.bold(opts.service)}`
      );

      let result: Awaited<ReturnType<typeof client.deployments.deploy>>;

      try {
        if (opts.intent) {
          result = await client.deployments.deployWithIntent(opts.service, opts.intent);
        } else {
          result = await client.deployments.deploy(opts.service, {
            commitSha:     opts.commit,
            commitMessage: opts.message,
            branch:        opts.branch,
            strategy:      opts.strategy as any,
          });
        }
      } catch (err) {
        s?.fail(c.error('Deploy request failed'));
        bail((err as Error).message);
      }

      const deploymentId = result.deployment.id;
      if (s) s.text = `Deployment ${c.id(deploymentId.slice(0, 8))} started — waiting…`;

      // Poll until terminal status or timeout
      let deployment = result.deployment;
      const deadline = Date.now() + MAX_POLL_MS;
      let consecutiveErrors = 0;

      while (!TERMINAL.has(deployment.status.toUpperCase())) {
        if (Date.now() > deadline) {
          s?.warn(`Timed out after ${MAX_POLL_MS / 60_000} min — deployment may still be running`);
          console.log(c.dim(`  Check the dashboard for deployment ${deploymentId}`));
          process.exit(1);
        }
        await sleep(POLL_MS);
        try {
          deployment = await client.deployments.get(deploymentId);
          consecutiveErrors = 0;
          s && (s.text = `Status: ${statusColor(deployment.status)}`);
        } catch (pollErr) {
          consecutiveErrors++;
          if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
            s?.fail(c.error('Lost contact with API after multiple retries'));
            bail(`Poll failed: ${(pollErr as Error).message}`);
          }
          // transient — keep polling
        }
      }

      if (opts.json) {
        jsonOut(deployment);
      }

      const ok = !['FAILED', 'CANCELLED'].includes(deployment.status.toUpperCase());

      if (ok) {
        s?.succeed(c.success(`Deployment ${statusColor(deployment.status)}`));
      } else {
        s?.fail(c.error(`Deployment ${statusColor(deployment.status)}`));
      }

      console.log();
      console.log('  ' + c.dim('ID:      ') + c.id(deployment.id));
      console.log('  ' + c.dim('Status:  ') + statusColor(deployment.status));
      if (deployment.commitSha) {
        console.log('  ' + c.dim('Commit:  ') + c.muted(deployment.commitSha.slice(0, 8)));
      }
      if (deployment.deployUrl) {
        console.log('  ' + c.dim('URL:     ') + c.url(deployment.deployUrl));
      }
      if (deployment.completedAt) {
        console.log('  ' + c.dim('Finished:') + ' ' + fmtDate(deployment.completedAt));
      }
      if (deployment.error) {
        console.log('  ' + c.dim('Error:   ') + c.error(deployment.error));
      }
      console.log();

      if (!ok) process.exit(1);
    });
}
