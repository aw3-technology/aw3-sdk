import type { Command } from 'commander';
import { confirm } from '@inquirer/prompts';
import type { AW3Config } from '../lib/config.js';
import { buildClient } from '../lib/client.js';
import { getDeploymentIds } from '@aw3/sdk';
import { spin, c, bail, jsonOut } from '../lib/ui.js';

export function registerRollback(program: Command): void {
  program
    .command('rollback')
    .description('Roll back a deployment to the previous stable version')
    .requiredOption('--deployment <id>', 'Deployment ID to roll back')
    .option('--to <targetId>',   'Target deployment ID to roll back to (default: last successful)')
    .option('--approval <id>',   'Approved ApprovalRequest ID (required for production environments)')
    .option('--yes',             'Skip confirmation prompt')
    .option('--token <token>',   'API token (overrides config/env)')
    .option('--url <url>',       'API base URL (overrides config/env)')
    .option('--json',            'Output raw JSON')
    .action(async (opts: {
      deployment: string;
      to?: string;
      approval?: string;
      yes?: boolean;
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

      if (!opts.yes && !opts.json) {
        console.log();
        console.log(c.warn('⚠') + '  Rolling back deployment ' + c.bold(opts.deployment));
        if (opts.to) {
          console.log(c.dim(`   → Target: ${opts.to}`));
        }
        console.log();

        const ok = await confirm({ message: 'Proceed with rollback?', default: false });
        if (!ok) {
          console.log(c.dim('Aborted.'));
          return;
        }
        console.log();
      }

      const s = opts.json ? null : spin('Rolling back…');

      try {
        const result = await client.deployments.rollback(opts.deployment, opts.to, opts.approval);

        if (opts.json) {
          jsonOut(result);
        }

        // Rollback re-deploys the target's commit as new deployment(s).
        const ids = getDeploymentIds(result);
        s?.succeed(c.success('Rollback initiated'));

        console.log();
        if (result.rolledBackTo) {
          console.log('  ' + c.dim('Rolled back to:  ') + c.id(result.rolledBackTo));
        }
        for (const id of ids) {
          console.log('  ' + c.dim('New deployment:  ') + c.id(id));
        }
        for (const f of result.failedTargets ?? []) {
          console.log('  ' + c.dim(`Target ${f.targetId.slice(0, 8)}: `) + c.error(f.error));
        }
        if (ids.length) console.log(c.dim(`\n  Track with: aw3 logs --deployment ${ids[0]} --follow`));
        console.log();
      } catch (err) {
        s?.fail(c.error('Rollback failed'));
        bail((err as Error).message);
      }
    });
}
