import { Command } from 'commander';
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

export function registerPreview(program: Command): void {
  const cmd = program.command('preview').description('Manage preview environments');

  // ── preview list ──────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List active preview environments')
    .option('--project <id>', 'Filter by project ID')
    .option('--limit <n>',    'Max results (default: 20)', '20')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { project?: string; limit: string; token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching preview environments…');
      try {
        const result = await rawRequest<{ data: any[] }>(
          'GET', '/preview-deployments', overrides, undefined,
          { projectId: opts.project, limit: opts.limit },
        );
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Preview environments'));
        console.log();
        printTable(
          ['ID', 'NAME / BRANCH', 'STATUS', 'URL', 'CREATED'],
          (result.data ?? []).map((p: any) => [
            c.id((p.id ?? '').slice(0, 8)),
            c.bold(p.name ?? p.branch ?? ''),
            statusColor(p.status ?? ''),
            p.url ? c.url(p.url) : c.dim('—'),
            fmtDate(p.createdAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── preview get ───────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get preview environment details')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching preview environment…');
      try {
        const env = await rawRequest<any>('GET', `/preview-deployments/${id}`, overrides);
        if (opts.json) jsonOut(env);
        s?.succeed(c.success('Preview environment'));
        console.log();
        console.log('  ' + c.dim('ID:      ') + c.id(env.id));
        console.log('  ' + c.dim('Name:    ') + c.bold(env.name ?? env.branch ?? ''));
        console.log('  ' + c.dim('Status:  ') + statusColor(env.status ?? ''));
        if (env.url) console.log('  ' + c.dim('URL:     ') + c.url(env.url));
        if (env.branch) console.log('  ' + c.dim('Branch:  ') + env.branch);
        if (env.commitSha) console.log('  ' + c.dim('Commit:  ') + c.dim(env.commitSha.slice(0, 12)));
        console.log('  ' + c.dim('Created: ') + fmtDate(env.createdAt));
        if (env.expiresAt) console.log('  ' + c.dim('Expires: ') + fmtDate(env.expiresAt));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── preview create ────────────────────────────────────────────────────────────

  cmd
    .command('create')
    .description('Create a preview environment from a branch or PR')
    .requiredOption('--service <id>', 'Service ID to deploy')
    .option('--branch <branch>',     'Source branch (default: current git branch)')
    .option('--name <name>',         'Custom preview name (auto-generated if omitted)')
    .option('--commit <sha>',        'Specific commit SHA')
    .option('--ttl <hours>',         'Auto-delete after N hours (default: 72)', '72')
    .option('--token <token>',       'API token (overrides config/env)')
    .option('--url <url>',           'API base URL (overrides config/env)')
    .option('--json',                'Output raw JSON')
    .action(async (opts: {
      service: string; branch?: string; name?: string; commit?: string; ttl: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Creating preview environment…');
      try {
        const env = await rawRequest<any>('POST', '/preview-deployments', overrides, {
          serviceId: opts.service,
          branch:    opts.branch,
          name:      opts.name,
          commitSha: opts.commit,
          ttlHours:  parseInt(opts.ttl, 10),
        });
        if (opts.json) jsonOut(env);
        s?.succeed(c.success('Preview environment created'));
        console.log();
        console.log('  ' + c.dim('ID:     ') + c.id(env.id));
        console.log('  ' + c.dim('Status: ') + statusColor(env.status ?? 'PENDING'));
        if (env.url) console.log('  ' + c.dim('URL:    ') + c.url(env.url));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── preview delete ────────────────────────────────────────────────────────────

  cmd
    .command('delete <id>')
    .description('Delete a preview environment')
    .option('--yes, -y',      'Skip confirmation')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (id: string, opts: { yes?: boolean; token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = spin(`Deleting preview environment ${c.id(id.slice(0, 8))}…`);
      try {
        await rawRequest<void>('DELETE', `/preview-deployments/${id}`, overrides);
        s.succeed(c.success('Preview environment deleted'));
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
