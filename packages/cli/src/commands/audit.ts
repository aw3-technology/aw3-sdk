import { Command } from 'commander';
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

export function registerAudit(program: Command): void {
  const cmd = program.command('audit').description('View the immutable audit log');

  // ── audit list ────────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List audit log entries')
    .option('--limit <n>',      'Number of entries (default: 50, max: 200)', '50')
    .option('--action <action>', 'Filter by action type (e.g. deployment.created)')
    .option('--resource <res>',  'Filter by resource type (e.g. deployment)')
    .option('--user <userId>',   'Filter by user ID')
    .option('--outcome <out>',   'Filter by outcome: success | failure')
    .option('--since <date>',    'Start time (ISO 8601, e.g. 2026-01-01T00:00:00Z)')
    .option('--until <date>',    'End time (ISO 8601)')
    .option('--cursor <id>',     'Continue from a previous page (printed after a full page)')
    .option('--token <token>',   'API token (overrides config/env)')
    .option('--url <url>',       'API base URL (overrides config/env)')
    .option('--json',            'Output raw JSON')
    .action(async (opts: {
      cursor?: string;
      limit: string; action?: string; resource?: string;
      user?: string; outcome?: string; since?: string; until?: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching audit log…');
      try {
        const result = await rawRequest<{ data: any[]; nextCursor?: string; pagination?: { hasMore?: boolean; nextCursor?: string } }>(
          'GET', '/audit-logs', overrides, undefined, {
            cursor:   opts.cursor,
            limit:    opts.limit,
            action:   opts.action,
            resource: opts.resource,
            userId:   opts.user,
            outcome:  opts.outcome,
            since:    opts.since,
            until:    opts.until,
          },
        );
        if (opts.json) jsonOut(result);
        s?.succeed(c.success(`Audit log (${(result.data ?? []).length} entries)`));
        console.log();
        printTable(
          ['TIME', 'USER', 'ACTION', 'RESOURCE', 'OUTCOME'],
          (result.data ?? []).map((e: any) => [
            fmtDate(e.timestamp ?? e.createdAt),
            c.dim((e.userId ?? e.userEmail ?? '').slice(0, 16)),
            c.bold(e.action ?? ''),
            e.resource ?? c.dim('—'),
            statusColor(e.outcome === 'success' ? 'SUCCESS' : 'FAILED'),
          ]),
        );
        const nextCursor = result.pagination?.nextCursor ?? result.nextCursor;
        if (nextCursor) {
          console.log(c.dim(`  (more results available — next page: --cursor ${nextCursor})`));
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── audit verify ─────────────────────────────────────────────────────────────

  cmd
    .command('verify')
    .description('Verify audit log hash-chain integrity')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Verifying audit log integrity…');
      try {
        const result = await rawRequest<any>('GET', '/audit-logs/verify', overrides);
        if (opts.json) jsonOut(result);
        // GET /audit-logs/verify → { verified, totalEntries, firstTamperedId? } (admin role)
        if (result.verified ?? result.valid) {
          s?.succeed(c.success(`Audit log integrity verified — hash chain is intact (${result.totalEntries ?? '?'} entries)`));
        } else {
          s?.fail(c.error('Audit log integrity check FAILED'));
          const first = result.firstTamperedId ?? result.firstViolationId;
          if (first) {
            console.log(c.error(`  First violation at entry: ${first}`));
          }
          process.exitCode = 1;
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
