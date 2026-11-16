import type { Command } from 'commander';
import { confirm } from '@inquirer/prompts';
import type { AW3Config } from '../lib/config.js';
import { buildClient } from '../lib/client.js';
import { spin, c, statusColor, bail, jsonOut } from '../lib/ui.js';

export function registerRollback(program: Command): void {
  program
    .command('rollback')
    .description('Roll back a deployment to the previous stable version')
    .requiredOption('--deployment <id>', 'Deployment ID to roll back')
    .option('--to <targetId>',   'Target deployment ID to roll back to (default: last successful)')
    .option('--yes',             'Skip confirmation prompt')
    .option('--token <token>',   'API token (overrides config/env)')
    .option('--url <url>',       'API base URL (overrides config/env)')
    .option('--json',            'Output raw JSON')
    .action(async (opts: {
      deployment: string;
      to?: string;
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
        const result = await client.deployments.rollback(opts.deployment, opts.to);

        if (opts.json) {
          jsonOut(result);
        }

        const d = result.deployment;
        s?.succeed(c.success('Rollback initiated'));

        console.log();
        console.log('  ' + c.dim('New deployment: ') + c.id(d.id));
        console.log('  ' + c.dim('Status:         ') + statusColor(d.status));
        if (d.deployUrl) {
          console.log('  ' + c.dim('URL:            ') + c.url(d.deployUrl));
        }
        if (result.message) {
          console.log('  ' + c.dim('Message:        ') + result.message);
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Rollback failed'));
        bail((err as Error).message);
      }
    });
}
