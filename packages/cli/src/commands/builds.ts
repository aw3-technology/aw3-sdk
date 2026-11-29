import { Command } from 'commander';
import { rawRequest } from '../lib/client.js';
import { resolveConfig } from '../lib/config.js';
import { spin, c, printTable, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

function printLine(line: string): void {
  if (/\berror\b/i.test(line)) console.log(c.error(line));
  else if (/\bwarn(ing)?\b/i.test(line)) console.log(c.warn(line));
  else console.log(line);
}

export function registerBuilds(program: Command): void {
  const cmd = program.command('builds').description('Manage CI builds');

  // ── builds list ───────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List recent builds')
    .option('--service <id>', 'Filter by service ID')
    .option('--status <s>',   'Filter by status: pending | building | success | failed | cancelled')
    .option('--branch <b>',   'Filter by branch')
    .option('--limit <n>',    'Max results (default: 20)', '20')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: {
      service?: string; status?: string; branch?: string; limit: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching builds…');
      try {
        const result = await rawRequest<{ data: any[] }>(
          'GET', '/builds', overrides, undefined,
          { serviceId: opts.service, status: opts.status, branch: opts.branch, limit: opts.limit },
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
            b.durationSeconds != null ? `${b.durationSeconds}s` : c.dim('—'),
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
        if (build.durationSeconds != null) console.log('  ' + c.dim('Duration: ') + `${build.durationSeconds}s`);
        console.log('  ' + c.dim('Started:  ') + fmtDate(build.startedAt ?? build.createdAt));
        if (build.completedAt) console.log('  ' + c.dim('Finished: ') + fmtDate(build.completedAt));
        if (build.imageRef) console.log('  ' + c.dim('Image:    ') + build.imageRef);
        if (build.errorMessage) console.log('  ' + c.dim('Error:    ') + c.error(build.errorMessage));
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
    .option('-f, --follow',   'Stream live logs until the build finishes')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (id: string, opts: { follow?: boolean; token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      try {
        if (!opts.follow) {
          // Stored logs are the `logs` text column on the build (there is no /builds/:id/logs).
          const build = await rawRequest<any>('GET', `/builds/${id}`, overrides);
          const lines = String(build.logs ?? '').split('\n').filter(Boolean);
          if (lines.length === 0) console.log(c.dim('(no logs yet)'));
          for (const line of lines) printLine(line);
          console.log();
          console.log(c.dim('Build status: ') + statusColor(build.status ?? ''));
          return;
        }

        // SSE: GET /builds/:id/logs/stream sends {type:'log',line} … {type:'done',status}.
        const config = resolveConfig(overrides);
        const res = await fetch(`${config.baseUrl.replace(/\/$/, '')}/builds/${id}/logs/stream`, {
          headers: { Authorization: `Bearer ${config.token}`, Accept: 'text/event-stream' },
        });
        if (!res.ok || !res.body) {
          let msg = `HTTP ${res.status}: ${res.statusText}`;
          try { const d = await res.json() as { error?: string }; msg = d.error ?? msg; } catch { /* not JSON */ }
          bail(msg);
        }
        process.on('SIGINT', () => process.exit(0));
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split('\n');
          buffer = parts.pop() ?? '';
          for (const raw of parts) {
            if (!raw.startsWith('data:')) continue;
            let ev: any;
            try { ev = JSON.parse(raw.slice(5).trim()); } catch { continue; }
            if (ev.type === 'log') printLine(String(ev.line ?? ''));
            else if (ev.type === 'error') console.log(c.error(String(ev.message ?? 'stream error')));
            else if (ev.type === 'done') {
              console.log();
              console.log(c.dim('Build status: ') + statusColor(String(ev.status ?? '')));
              if (String(ev.status) === 'failed') process.exitCode = 1;
              return;
            }
          }
        }
      } catch (err) {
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
