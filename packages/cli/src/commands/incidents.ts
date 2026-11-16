import { Command } from 'commander';
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

export function registerIncidents(program: Command): void {
  const cmd = program.command('incidents').description('View and manage incidents');

  // ── incidents list ────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List recent incidents')
    .option('--status <status>', 'Filter: open | resolved | all (default: open)', 'open')
    .option('--limit <n>',       'Max results (default: 20)', '20')
    .option('--token <token>',   'API token (overrides config/env)')
    .option('--url <url>',       'API base URL (overrides config/env)')
    .option('--json',            'Output raw JSON')
    .action(async (opts: { status: string; limit: string; token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching incidents…');
      try {
        const result = await rawRequest<{ data: any[] }>(
          'GET', '/incidents', overrides, undefined,
          { status: opts.status !== 'all' ? opts.status : undefined, limit: opts.limit },
        );
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Incidents'));
        console.log();
        printTable(
          ['ID', 'TITLE', 'SEVERITY', 'STATUS', 'STARTED'],
          (result.data ?? []).map((i: any) => [
            c.id((i.id ?? '').slice(0, 8)),
            c.bold(i.title ?? ''),
            i.severity ?? '',
            statusColor(i.status ?? ''),
            fmtDate(i.startedAt ?? i.createdAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── incidents get ─────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get incident details')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching incident…');
      try {
        const incident = await rawRequest<any>('GET', `/incidents/${id}`, overrides);
        if (opts.json) jsonOut(incident);
        s?.succeed(c.success('Incident'));
        console.log();
        console.log('  ' + c.dim('ID:        ') + c.id(incident.id));
        console.log('  ' + c.dim('Title:     ') + c.bold(incident.title));
        console.log('  ' + c.dim('Status:    ') + statusColor(incident.status ?? ''));
        console.log('  ' + c.dim('Severity:  ') + (incident.severity ?? c.dim('—')));
        if (incident.description) console.log('  ' + c.dim('Desc:      ') + incident.description);
        console.log('  ' + c.dim('Started:   ') + fmtDate(incident.startedAt ?? incident.createdAt));
        if (incident.resolvedAt) console.log('  ' + c.dim('Resolved:  ') + fmtDate(incident.resolvedAt));
        if (incident.assignee) console.log('  ' + c.dim('Assignee:  ') + incident.assignee);
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── incidents acknowledge ─────────────────────────────────────────────────────

  cmd
    .command('ack <id>')
    .description('Acknowledge an incident')
    .option('--message <msg>', 'Acknowledgement note')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (id: string, opts: { message?: string; token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = spin(`Acknowledging incident ${c.id(id.slice(0, 8))}…`);
      try {
        await rawRequest<void>('POST', `/incidents/${id}/acknowledge`, overrides, {
          message: opts.message,
        });
        s.succeed(c.success('Incident acknowledged'));
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── incidents resolve ─────────────────────────────────────────────────────────

  cmd
    .command('resolve <id>')
    .description('Resolve an incident')
    .option('--message <msg>', 'Resolution summary or postmortem link')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (id: string, opts: { message?: string; token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin(`Resolving incident ${c.id(id.slice(0, 8))}…`);
      try {
        const result = await rawRequest<any>('POST', `/incidents/${id}/resolve`, overrides, {
          resolution: opts.message,
        });
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Incident resolved'));
        if (result.resolvedAt) console.log(c.dim(`  Resolved at: ${fmtDate(result.resolvedAt)}`));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
