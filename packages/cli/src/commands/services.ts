import { Command } from 'commander';
import { buildClient } from '../lib/client.js';
import { spin, c, printTable, fmtDate, bail, jsonOut, truncate } from '../lib/ui.js';

export function registerServices(program: Command): void {
  const cmd = program.command('services').description('Manage services');

  // ── services list ─────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List services')
    .option('--env <envId>',    'Filter by environment ID')
    .option('--token <token>',  'API token (overrides config/env)')
    .option('--url <url>',      'API base URL (overrides config/env)')
    .option('--json',           'Output raw JSON')
    .action(async (opts: { env?: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching services…');
      try {
        const result   = await client.services.list(opts.env);
        // The API ignores an environmentId outside your org and returns every service,
        // so filter here too.
        const services = (result.data ?? []).filter(svc => !opts.env || svc.environmentId === opts.env);

        if (opts.json) jsonOut(services);

        s?.succeed(c.success(`${services.length} service(s)`));
        console.log();

        printTable(
          ['ID', 'NAME', 'RUNTIME', 'ENV', 'UPDATED'],
          services.map(svc => [
            c.id(svc.id.slice(0, 8)),
            c.bold(svc.name),
            c.dim(svc.runtimeProfile ?? '—'),
            c.dim(svc.environmentId.slice(0, 8)),
            fmtDate(svc.updatedAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── services get ─────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get details for a service')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching service…');
      try {
        const svc = await client.services.get(id);

        if (opts.json) jsonOut(svc);

        s?.succeed(c.success(svc.name));
        console.log();
        console.log('  ' + c.dim('ID:          ') + c.id(svc.id));
        console.log('  ' + c.dim('Name:        ') + c.bold(svc.name));
        console.log('  ' + c.dim('Environment: ') + c.id(svc.environmentId));
        console.log('  ' + c.dim('Runtime:     ') + (svc.runtimeProfile ?? c.dim('—')));
        if (svc.buildCommand) {
          console.log('  ' + c.dim('Build cmd:   ') + c.muted(svc.buildCommand));
        }
        if (svc.startCommand) {
          console.log('  ' + c.dim('Start cmd:   ') + c.muted(svc.startCommand));
        }
        if (svc.deployUrl) {
          console.log('  ' + c.dim('URL:         ') + c.url(svc.deployUrl));
        }
        console.log('  ' + c.dim('Updated:     ') + fmtDate(svc.updatedAt));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── services health ───────────────────────────────────────────────────────────

  cmd
    .command('health <id>')
    .description('Show recent health checks for a service')
    .option('--limit <n>',     'Number of results', '10')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (id: string, opts: { limit: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const rawLimit = parseInt(opts.limit, 10);
      if (isNaN(rawLimit) || rawLimit < 1) bail(`--limit must be a positive integer (got "${opts.limit}")`);
      const limit = Math.min(rawLimit, 100);
      const s = opts.json ? null : spin('Fetching health checks…');

      try {
        const result = await client.services.listHealthChecks(id, { limit });
        const checks = (result.data ?? []).filter(hc => hc.serviceId === id);

        if (opts.json) jsonOut(checks);

        s?.succeed(c.success(`${checks.length} health check(s)`));
        console.log();

        printTable(
          ['TARGET', 'STATUS', 'LATENCY', 'CODE', 'CHECKED AT'],
          checks.map(hc => {
            const statusStr = hc.status;
            const colored   = ['healthy'].includes(statusStr) ? c.success(statusStr)
              : ['unhealthy'].includes(statusStr)             ? c.error(statusStr)
              : c.warn(statusStr);
            return [
              c.id(hc.providerTargetId.slice(0, 8)),
              colored,
              hc.latencyMs != null ? `${hc.latencyMs}ms` : c.dim('—'),
              hc.statusCode != null ? String(hc.statusCode) : c.dim('—'),
              fmtDate(hc.checkedAt),
            ];
          }),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
