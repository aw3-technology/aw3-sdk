import { Command } from 'commander';
import { execSync } from 'node:child_process';
import { confirm } from '@inquirer/prompts';
import { rawRequest, buildClient } from '../lib/client.js';
import { spin, c, printTable, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

export function registerPreview(program: Command): void {
  const cmd = program.command('preview').description('Manage preview environments');

  // ── preview list ──────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List active preview environments')
    .option('--project <id>', 'Filter by project ID')
    .option('--service <id>', 'Filter by service ID')
    .option('--status <s>',   'Filter by status: pending | building | deploying | live | failed | destroyed')
    .option('--limit <n>',    'Max results (default: 20)', '20')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { project?: string; service?: string; status?: string; limit: string; token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching preview environments…');
      try {
        const result = await rawRequest<{ data: any[] }>(
          'GET', '/preview-deployments', overrides, undefined,
          { projectId: opts.project, serviceId: opts.service, status: opts.status },
        );
        // The route returns up to 100 rows and takes no limit param.
        const limit = Math.max(1, parseInt(opts.limit, 10) || 20);
        const rows = (result.data ?? []).slice(0, limit);
        if (opts.json) jsonOut(rows);
        s?.succeed(c.success(`Preview environments (${rows.length})`));
        console.log();
        printTable(
          ['ID', 'PR', 'BRANCH', 'STATUS', 'URL', 'CREATED'],
          rows.map((p: any) => [
            c.id((p.id ?? '').slice(0, 8)),
            p.prNumber != null ? `#${p.prNumber}` : c.dim('—'),
            c.bold(p.prBranch ?? ''),
            statusColor(p.status ?? ''),
            p.previewUrl ? c.url(p.previewUrl) : c.dim('—'),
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
        if (env.prTitle) console.log('  ' + c.dim('Title:   ') + c.bold(env.prTitle));
        console.log('  ' + c.dim('PR:      ') + `#${env.prNumber}`);
        console.log('  ' + c.dim('Status:  ') + statusColor(env.status ?? ''));
        if (env.previewUrl) console.log('  ' + c.dim('URL:     ') + c.url(env.previewUrl));
        if (env.prBranch) console.log('  ' + c.dim('Branch:  ') + env.prBranch);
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
    .description('Register a preview environment for a pull request')
    .requiredOption('--service <id>', 'Service ID to deploy')
    .option('--branch <branch>',     'Source branch (default: current git branch)')
    .option('--pr <number>',         'Pull request number (required by the API)')
    .option('--name <name>',         'Preview title (default: "PR #<number>")')
    .option('--commit <sha>',        'Specific commit SHA')
    .option('--ttl <hours>',         'Auto-delete after N hours', '72')
    .option('--token <token>',       'API token (overrides config/env)')
    .option('--url <url>',           'API base URL (overrides config/env)')
    .option('--json',                'Output raw JSON')
    .action(async (opts: {
      service: string; branch?: string; pr?: string; name?: string; commit?: string; ttl: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      // POST /preview-deployments is keyed by pull request: projectId, serviceId,
      // prNumber and prBranch are all required.
      const prNumber = opts.pr ? parseInt(opts.pr, 10) : NaN;
      if (!Number.isInteger(prNumber) || prNumber < 1) {
        bail('--pr <number> is required: previews are tied to a pull request. ' +
             'Open PRs get previews automatically from the GitHub integration (https://app.aw3.host).');
      }
      let branch = opts.branch;
      if (!branch) {
        try { branch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
        catch { /* not a git checkout */ }
      }
      if (!branch || branch === 'HEAD') bail('--branch is required (could not detect the current git branch)');
      const ttlHours = parseInt(opts.ttl, 10);
      if (isNaN(ttlHours) || ttlHours < 1) bail(`--ttl must be a positive number of hours (got "${opts.ttl}")`);

      const s = opts.json ? null : spin('Creating preview environment…');
      try {
        // Resolve the service's project: service → environment → project.
        const client = buildClient(overrides);
        const svc = await client.services.get(opts.service);
        const env = await client.services.getEnvironment(svc.environmentId);

        const preview = await rawRequest<any>('POST', '/preview-deployments', overrides, {
          projectId: env.projectId,
          serviceId: opts.service,
          prNumber,
          prBranch:  branch,
          prTitle:   opts.name,
          commitSha: opts.commit,
          expiresAt: new Date(Date.now() + ttlHours * 3_600_000).toISOString(),
        });
        if (opts.json) jsonOut(preview);
        s?.succeed(c.success('Preview environment created'));
        console.log();
        console.log('  ' + c.dim('ID:     ') + c.id(preview.id));
        console.log('  ' + c.dim('PR:     ') + `#${preview.prNumber} (${preview.prBranch})`);
        console.log('  ' + c.dim('Status: ') + statusColor(preview.status ?? 'pending'));
        if (preview.previewUrl) console.log('  ' + c.dim('URL:    ') + c.url(preview.previewUrl));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── preview delete ────────────────────────────────────────────────────────────

  cmd
    .command('delete <id>')
    .description('Destroy a preview environment')
    .option('-y, --yes',      'Skip confirmation')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (id: string, opts: { yes?: boolean; token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      if (!opts.yes) {
        const ok = await confirm({ message: `Destroy preview environment ${c.bold(id)}?`, default: false });
        if (!ok) { console.log(c.dim('Aborted.')); return; }
      }

      const s = spin(`Destroying preview environment ${c.id(id.slice(0, 8))}…`);
      try {
        // No DELETE route: previews are torn down with POST /preview-deployments/:id/destroy.
        await rawRequest<void>('POST', `/preview-deployments/${id}/destroy`, overrides);
        s.succeed(c.success('Preview environment destroyed'));
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
