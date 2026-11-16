import { Command } from 'commander';
import { buildClient } from '../lib/client.js';
import { spin, c, printTable, fmtDate, bail, jsonOut } from '../lib/ui.js';

export function registerOrgs(program: Command): void {
  const cmd = program.command('orgs').description('List and inspect organizations');

  // ── orgs list ─────────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List organizations')
    .option('--limit <n>',     'Number of results', '25')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (opts: { limit: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const rawLimit = parseInt(opts.limit, 10);
      if (isNaN(rawLimit) || rawLimit < 1) bail(`--limit must be a positive integer (got "${opts.limit}")`);
      const limit = Math.min(rawLimit, 100);
      const s = opts.json ? null : spin('Fetching orgs…');

      try {
        const result = await client.services.listOrgs({ limit });
        const orgs   = Array.isArray(result) ? result : result.data ?? [];

        if (opts.json) jsonOut(orgs);

        s?.succeed(c.success(`${orgs.length} org(s)`));
        console.log();

        printTable(
          ['ID', 'NAME', 'SLUG', 'PLAN', 'CREATED'],
          orgs.map(o => [
            c.id(o.id.slice(0, 8)),
            c.bold(o.name),
            c.dim(o.slug),
            o.plan,
            fmtDate(o.createdAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── orgs get ──────────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get details for an organization')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching org…');
      try {
        const org = await client.services.getOrg(id);

        if (opts.json) jsonOut(org);

        s?.succeed(c.success(org.name));
        console.log();
        console.log('  ' + c.dim('ID:      ') + c.id(org.id));
        console.log('  ' + c.dim('Name:    ') + c.bold(org.name));
        console.log('  ' + c.dim('Slug:    ') + org.slug);
        console.log('  ' + c.dim('Plan:    ') + org.plan);
        if (org.billingEmail) {
          console.log('  ' + c.dim('Billing: ') + org.billingEmail);
        }
        if (org.customSubdomain) {
          console.log('  ' + c.dim('Domain:  ') + c.url(org.customSubdomain));
        }
        console.log('  ' + c.dim('Created: ') + fmtDate(org.createdAt));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
