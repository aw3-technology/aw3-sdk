import { Command } from 'commander';
import { buildClient } from '../lib/client.js';
import { spin, c, printTable, fmtDate, bail, jsonOut } from '../lib/ui.js';

export function registerEnvs(program: Command): void {
  const cmd = program.command('envs').description('List and inspect environments');

  // ── envs list ─────────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List environments for a project')
    .requiredOption('--project <projectId>', 'Project ID')
    .option('--token <token>',  'API token (overrides config/env)')
    .option('--url <url>',      'API base URL (overrides config/env)')
    .option('--json',           'Output raw JSON')
    .action(async (opts: { project: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching environments…');
      try {
        const result = await client.services.listEnvironments(opts.project);
        const envs   = Array.isArray(result) ? result : result.data ?? [];

        if (opts.json) jsonOut(envs);

        s?.succeed(c.success(`${envs.length} environment(s)`));
        console.log();

        printTable(
          ['ID', 'NAME', 'PRODUCTION', 'AUTO-DEPLOY BRANCH', 'CREATED'],
          envs.map(e => [
            c.id(e.id.slice(0, 8)),
            c.bold(e.name),
            e.isProduction ? c.warn('yes') : c.dim('no'),
            e.autoDeployBranch ?? c.dim('—'),
            fmtDate(e.createdAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── envs get ──────────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get details for an environment')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching environment…');
      try {
        const env = await client.services.getEnvironment(id);

        if (opts.json) jsonOut(env);

        s?.succeed(c.success(env.name));
        console.log();
        console.log('  ' + c.dim('ID:          ') + c.id(env.id));
        console.log('  ' + c.dim('Name:        ') + c.bold(env.name));
        console.log('  ' + c.dim('Project:     ') + c.id(env.projectId));
        console.log('  ' + c.dim('Production:  ') + (env.isProduction ? c.warn('yes') : c.dim('no')));
        if (env.autoDeployBranch) {
          console.log('  ' + c.dim('Auto-deploy: ') + c.dim(env.autoDeployBranch));
        }
        console.log('  ' + c.dim('Created:     ') + fmtDate(env.createdAt));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
