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
    .option('--status <status>', 'Filter: open | investigating | resolved | all (default: open)', 'open')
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
        const result = await rawRequest<{ incidents?: any[]; data?: any[]; total?: number }>(
          'GET', '/incidents', overrides, undefined,
          { status: opts.status !== 'all' ? opts.status : undefined, limit: opts.limit },
        );
        // GET /incidents → { incidents, total, limit, offset }
        const incidents = result.incidents ?? result.data ?? [];
        if (opts.json) jsonOut(incidents);
        s?.succeed(c.success(`Incidents (${incidents.length}${result.total != null ? ` of ${result.total}` : ''})`));
        console.log();
        printTable(
          ['ID', 'TITLE', 'SEVERITY', 'STATUS', 'STARTED'],
          incidents.map((i: any) => [
            c.id((i.id ?? '').slice(0, 8)),
            c.bold(i.title ?? ''),
            i.severity ?? '',
            statusColor(i.status ?? ''),
            fmtDate(i.detectedAt ?? i.createdAt),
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
        const res = await rawRequest<any>('GET', `/incidents/${id}`, overrides);
        const incident = res?.incident ?? res;  // → { incident }
        if (opts.json) jsonOut(incident);
        s?.succeed(c.success('Incident'));
        console.log();
        console.log('  ' + c.dim('ID:        ') + c.id(incident.id));
        console.log('  ' + c.dim('Title:     ') + c.bold(incident.title));
        console.log('  ' + c.dim('Status:    ') + statusColor(incident.status ?? ''));
        console.log('  ' + c.dim('Severity:  ') + (incident.severity ?? c.dim('—')));
        if (incident.description) console.log('  ' + c.dim('Desc:      ') + incident.description);
        console.log('  ' + c.dim('Detected:  ') + fmtDate(incident.detectedAt ?? incident.createdAt));
        if (incident.acknowledgedAt) console.log('  ' + c.dim('Acked:     ') + fmtDate(incident.acknowledgedAt));
        if (incident.resolvedAt) console.log('  ' + c.dim('Resolved:  ') + fmtDate(incident.resolvedAt));
        if (incident.rootCause) console.log('  ' + c.dim('Cause:     ') + incident.rootCause);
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
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (id: string, opts: { token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = spin(`Acknowledging incident ${c.id(id.slice(0, 8))}…`);
      try {
        // Moves the incident to status "investigating".
        await rawRequest<void>('POST', `/incidents/${id}/acknowledge`, overrides, {});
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
    .option('--message <msg>', 'Root cause / resolution summary')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (id: string, opts: { message?: string; token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin(`Resolving incident ${c.id(id.slice(0, 8))}…`);
      try {
        // POST /incidents/:id/resolve takes { rootCause } and returns { incident }.
        const res = await rawRequest<any>('POST', `/incidents/${id}/resolve`, overrides, {
          rootCause: opts.message,
        });
        const result = res?.incident ?? res;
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
