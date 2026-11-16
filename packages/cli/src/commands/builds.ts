import { Command } from 'commander';
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

export function registerBuilds(program: Command): void {
  const cmd = program.command('builds').description('Manage CI builds');

  // ── builds list ───────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List recent builds')
    .option('--service <id>', 'Filter by service ID')
    .option('--project <id>', 'Filter by project ID')
    .option('--limit <n>',    'Max results (default: 20)', '20')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: {
      service?: string; project?: string; limit: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching builds…');
      try {
        const result = await rawRequest<{ data: any[] }>(
          'GET', '/builds', overrides, undefined,
          { serviceId: opts.service, projectId: opts.project, limit: opts.limit },
        );
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Builds'));
        console.log();
        printTable(
          ['ID', 'STATUS', 'BRANCH', 'COMMIT', 'DURATION', 'STARTED'],
          (result.data ?? []).map((b: any) => [
            c.id((b.id ?? '').slice(0, 8)),
            statusColor(b.status ?? ''),
            b.branch ?? '',
            c.dim((b.commitSha ?? '').slice(0, 7)),
            b.durationMs ? `${Math.round(b.durationMs / 1000)}s` : c.dim('—'),
            fmtDate(b.startedAt ?? b.createdAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── builds get ────────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get details for a build')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching build…');
      try {
        const build = await rawRequest<any>('GET', `/builds/${id}`, overrides);
        if (opts.json) jsonOut(build);
        s?.succeed(c.success('Build'));
        console.log();
        console.log('  ' + c.dim('ID:       ') + c.id(build.id));
        console.log('  ' + c.dim('Status:   ') + statusColor(build.status ?? ''));
        console.log('  ' + c.dim('Branch:   ') + (build.branch ?? c.dim('—')));
        console.log('  ' + c.dim('Commit:   ') + c.dim((build.commitSha ?? '').slice(0, 12)));
        if (build.commitMessage) console.log('  ' + c.dim('Message:  ') + build.commitMessage);
        if (build.durationMs) console.log('  ' + c.dim('Duration: ') + `${Math.round(build.durationMs / 1000)}s`);
        console.log('  ' + c.dim('Started:  ') + fmtDate(build.startedAt ?? build.createdAt));
        if (build.finishedAt) console.log('  ' + c.dim('Finished: ') + fmtDate(build.finishedAt));
        if (build.error) console.log('  ' + c.dim('Error:    ') + c.error(build.error));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── builds trigger ────────────────────────────────────────────────────────────

  cmd
    .command('trigger')
    .description('Trigger a new build')
    .requiredOption('--service <id>', 'Service ID')
    .option('--branch <branch>',      'Branch to build (default: main)')
    .option('--commit <sha>',         'Commit SHA to build')
    .option('--token <token>',        'API token (overrides config/env)')
    .option('--url <url>',            'API base URL (overrides config/env)')
    .option('--json',                 'Output raw JSON')
    .action(async (opts: {
      service: string; branch?: string; commit?: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Triggering build…');
      try {
        const build = await rawRequest<any>('POST', '/builds', overrides, {
          serviceId:  opts.service,
          branch:     opts.branch,
          commitSha:  opts.commit,
        });
        if (opts.json) jsonOut(build);
        s?.succeed(c.success('Build triggered'));
        console.log();
        console.log('  ' + c.dim('Build ID: ') + c.id(build.id));
        console.log('  ' + c.dim('Status:   ') + statusColor(build.status ?? 'PENDING'));
        console.log(c.dim(`\n  Stream logs with: aw3 builds logs ${build.id} --follow\n`));
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── builds logs ───────────────────────────────────────────────────────────────

  cmd
    .command('logs <id>')
    .description('View logs for a build')
    .option('--follow, -f',   'Stream live logs')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (id: string, opts: { follow?: boolean; token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = spin('Fetching build logs…');
      try {
        const result = await rawRequest<{ logs: any[] }>('GET', `/builds/${id}/logs`, overrides);
        s.succeed(c.success(`Build logs (${id.slice(0, 8)})`));
        console.log();
        for (const entry of result.logs ?? []) {
          const ts = entry.timestamp ? c.dim(new Date(entry.timestamp).toISOString().slice(11, 23)) : '';
          const msg = entry.message ?? entry.line ?? '';
          const lvl = (entry.level ?? '').toUpperCase();
          if (lvl === 'ERROR') {
            console.log(`${ts}  ${c.error(msg)}`);
          } else if (lvl === 'WARN') {
            console.log(`${ts}  ${c.warn(msg)}`);
          } else {
            console.log(`${ts}  ${msg}`);
          }
        }
        console.log();
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── builds cancel ─────────────────────────────────────────────────────────────

  cmd
    .command('cancel <id>')
    .description('Cancel a running build')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (id: string, opts: { token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = spin(`Cancelling build ${c.id(id.slice(0, 8))}…`);
      try {
        await rawRequest<void>('POST', `/builds/${id}/cancel`, overrides);
        s.succeed(c.success('Build cancelled'));
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
