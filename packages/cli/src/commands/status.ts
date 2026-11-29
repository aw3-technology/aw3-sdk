import type { Command } from 'commander';
import type { AW3Config } from '../lib/config.js';
import { buildClient } from '../lib/client.js';
import { printTable, statusColor, c, fmtDate, bail, jsonOut, truncate } from '../lib/ui.js';

export function registerStatus(program: Command): void {
  program
    .command('status')
    .description('Show recent deployments')
    .option('--service <id>', 'Filter by service ID')
    .option('--limit <n>',    'Number of results (max 100)', '10')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (opts: {
      service?: string;
      limit: string;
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

      const rawLimit = parseInt(opts.limit, 10);
      if (isNaN(rawLimit) || rawLimit < 1) {
        bail(`--limit must be a positive integer (got "${opts.limit}")`);
      }
      const limit = Math.min(rawLimit, 100);

      try {
        const result = await client.deployments.list({ serviceId: opts.service, limit });

        if (opts.json) {
          jsonOut(result);
        }

        // An unknown serviceId is ignored by the API (it returns all deployments).
        const deployments = (result.data ?? []).filter(d => !opts.service || d.serviceId === opts.service);
        const hasMore     = result.hasMore ?? false;

        console.log();
        if (opts.service) {
          console.log(c.bold('Deployments') + c.dim(` for service ${opts.service}`));
        } else {
          console.log(c.bold('Recent Deployments'));
        }
        console.log();

        printTable(
          ['ID', 'STATUS', 'COMMIT', 'CREATED', 'URL'],
          deployments.map(d => [
            c.id(d.id.slice(0, 8)),
            statusColor(d.status),
            d.commitSha ? c.muted(d.commitSha.slice(0, 8)) : c.dim('—'),
            fmtDate(d.createdAt),
            d.deployUrl ? truncate(d.deployUrl, 40) : c.dim('—'),
          ]),
        );

        if (hasMore) {
          console.log(c.dim(`\n  … more results available. Increase --limit to see them.`));
        }
        console.log();
      } catch (err) {
        bail(`Failed to fetch deployments: ${(err as Error).message}`);
      }
    });
}
