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

export function registerIntent(program: Command): void {
  program
    .command('intent')
    .description('Deploy using a natural language intent (AI-powered)')
    .requiredOption('--service <id>', 'Service ID to deploy')
    .argument('<intent>', 'Deployment instruction, e.g. "deploy to cheapest US region"')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (intent: string, opts: {
      service: string;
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

      if (!opts.json) {
        console.log();
        console.log(c.bold('Intent Deploy'));
        console.log(c.dim('  Service: ') + opts.service);
        console.log(c.dim('  Intent:  ') + c.info(`"${intent}"`));
        console.log();
      }

      const s = opts.json ? null : spin('Resolving intent with AI…');

      try {
        const result = await client.deployments.deployWithIntent(opts.service, intent);
        const deploymentId = result.deployment.id;

        s && (s.text = `Deployment ${c.id(deploymentId.slice(0, 8))} started — waiting…`);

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
        console.log('  ' + c.dim('ID:     ') + c.id(deployment.id));
        console.log('  ' + c.dim('Status: ') + statusColor(deployment.status));
        if (deployment.deployUrl) {
          console.log('  ' + c.dim('URL:    ') + c.url(deployment.deployUrl));
        }
        if (deployment.completedAt) {
          console.log('  ' + c.dim('Finished: ') + fmtDate(deployment.completedAt));
        }
        if (deployment.error) {
          console.log('  ' + c.dim('Error:  ') + c.error(deployment.error));
        }
        console.log();

        if (!ok) process.exit(1);
      } catch (err) {
        s?.fail(c.error('Intent deploy failed'));
        bail((err as Error).message);
      }
    });
}
