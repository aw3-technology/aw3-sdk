import { Command } from 'commander';
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

export function registerDrift(program: Command): void {
  const cmd = program.command('drift').description('Infrastructure drift detection');

  // ── drift list ────────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List drift detection results across services')
    .option('--project <id>', 'Filter by project ID')
    .option('--limit <n>',    'Max results (default: 20)', '20')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { project?: string; limit: string; token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching drift status…');
      try {
        const result = await rawRequest<{ data: any[] }>(
          'GET', '/drift', overrides, undefined,
          { projectId: opts.project, limit: opts.limit },
        );
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Drift detection'));
        console.log();
        const rows = result.data ?? [];
        const driftedRows = rows.filter((r: any) => r.drifted);
        if (driftedRows.length === 0) {
          console.log(c.success('  ✔ No drift detected across all services'));
        } else {
          console.log(c.warn(`  ⚠  ${driftedRows.length} service(s) have infrastructure drift`));
        }
        console.log();
        printTable(
          ['SERVICE', 'STATUS', 'CHANGES', 'LAST CHECKED'],
          rows.map((r: any) => [
            c.bold(r.serviceName ?? r.serviceId ?? ''),
            statusColor(r.drifted ? 'DEGRADED' : 'HEALTHY'),
            r.changeCount != null ? String(r.changeCount) : c.dim('—'),
            fmtDate(r.checkedAt ?? r.updatedAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── drift check ───────────────────────────────────────────────────────────────

  cmd
    .command('check <serviceId>')
    .description('Trigger an on-demand drift check for a service')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (serviceId: string, opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin(`Running drift check for ${c.id(serviceId.slice(0, 8))}…`);
      try {
        const result = await rawRequest<any>('POST', `/drift/${serviceId}/check`, overrides);
        if (opts.json) jsonOut(result);
        if (result.drifted) {
          s?.warn(c.warn(`Drift detected — ${result.changeCount ?? 'some'} change(s) found`));
        } else {
          s?.succeed(c.success('No drift detected'));
        }
        console.log();
        if (result.changes?.length) {
          printTable(
            ['RESOURCE', 'TYPE', 'EXPECTED', 'ACTUAL'],
            result.changes.map((ch: any) => [
              c.bold(ch.resource ?? ''),
              ch.type ?? '',
              c.dim(String(ch.expected ?? '')),
              c.warn(String(ch.actual ?? '')),
            ]),
          );
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── drift remediate ───────────────────────────────────────────────────────────

  cmd
    .command('remediate <serviceId>')
    .description('Apply remediation to bring service back in sync with desired state')
    .option('--dry-run',      'Preview changes without applying')
    .option('--yes, -y',      'Skip confirmation')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (serviceId: string, opts: {
      dryRun?: boolean; yes?: boolean;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin(
        opts.dryRun ? 'Previewing remediation…' : `Remediating drift for ${c.id(serviceId.slice(0, 8))}…`,
      );
      try {
        const result = await rawRequest<any>('POST', `/drift/${serviceId}/remediate`, overrides, {
          dryRun: !!opts.dryRun,
        });
        if (opts.json) jsonOut(result);
        if (opts.dryRun) {
          s?.succeed(c.info(`Dry-run: ${result.changes?.length ?? 0} change(s) would be applied`));
        } else {
          s?.succeed(c.success('Remediation applied'));
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
