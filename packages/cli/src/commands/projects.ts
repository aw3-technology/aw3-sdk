import { Command } from 'commander';
import { confirm } from '@inquirer/prompts';
import { buildClient } from '../lib/client.js';
import { spin, c, printTable, fmtDate, bail, jsonOut } from '../lib/ui.js';

export function registerProjects(program: Command): void {
  const cmd = program.command('projects').description('Manage projects');

  // ── projects list ─────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List projects')
    .option('--org <orgId>',   'Filter by organization ID')
    .option('--limit <n>',     'Number of results', '25')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (opts: { org?: string; limit: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const rawLimit = parseInt(opts.limit, 10);
      if (isNaN(rawLimit) || rawLimit < 1) bail(`--limit must be a positive integer (got "${opts.limit}")`);
      const limit = Math.min(rawLimit, 100);
      const s = opts.json ? null : spin('Fetching projects…');

      try {
        const result   = await client.services.listProjects({ orgId: opts.org, limit });
        const projects = Array.isArray(result) ? result : result.data ?? [];

        if (opts.json) jsonOut(projects);

        s?.succeed(c.success(`${projects.length} project(s)`));
        console.log();

        printTable(
          ['ID', 'NAME', 'BRANCH', 'REPO', 'CREATED'],
          projects.map(p => [
            c.id(p.id.slice(0, 8)),
            c.bold(p.name),
            c.dim(p.defaultBranch),
            p.repoUrl ? c.dim(p.repoUrl.replace(/^https?:\/\//, '')) : c.dim('—'),
            fmtDate(p.createdAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── projects get ──────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get details for a project')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching project…');
      try {
        const project = await client.services.getProject(id);

        if (opts.json) jsonOut(project);

        s?.succeed(c.success(project.name));
        console.log();
        console.log('  ' + c.dim('ID:          ') + c.id(project.id));
        console.log('  ' + c.dim('Name:        ') + c.bold(project.name));
        console.log('  ' + c.dim('Org:         ') + c.id(project.orgId));
        if (project.description) {
          console.log('  ' + c.dim('Description: ') + project.description);
        }
        if (project.repoUrl) {
          console.log('  ' + c.dim('Repo:        ') + c.url(project.repoUrl));
        }
        console.log('  ' + c.dim('Branch:      ') + c.dim(project.defaultBranch));
        console.log('  ' + c.dim('Created:     ') + fmtDate(project.createdAt));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── projects create ───────────────────────────────────────────────────────────

  cmd
    .command('create')
    .description('Create a new project')
    .requiredOption('--org <orgId>',         'Organization ID')
    .requiredOption('--name <name>',          'Project name')
    .option('--description <desc>',           'Project description')
    .option('--repo <url>',                   'Repository URL')
    .option('--branch <branch>',              'Default branch', 'main')
    .option('--token <token>',                'API token (overrides config/env)')
    .option('--url <url>',                    'API base URL (overrides config/env)')
    .option('--json',                         'Output raw JSON')
    .action(async (opts: {
      org: string;
      name: string;
      description?: string;
      repo?: string;
      branch: string;
      token?: string;
      url?: string;
      json?: boolean;
    }) => {
      if (!opts.name.trim())  bail('--name cannot be empty');
      if (!opts.org.trim())   bail('--org cannot be empty');

      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Creating project…');
      try {
        const project = await client.services.createProject({
          orgId:         opts.org.trim(),
          name:          opts.name.trim(),
          description:   opts.description,
          repoUrl:       opts.repo,
          defaultBranch: opts.branch,
        });

        if (opts.json) jsonOut(project);

        s?.succeed(c.success(`Project "${project.name}" created`));
        console.log();
        console.log('  ' + c.dim('ID:     ') + c.id(project.id));
        console.log('  ' + c.dim('Name:   ') + c.bold(project.name));
        console.log('  ' + c.dim('Org:    ') + c.id(project.orgId));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── projects delete ───────────────────────────────────────────────────────────

  cmd
    .command('delete <id>')
    .description('Delete a project')
    .option('--yes',           'Skip confirmation')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .action(async (id: string, opts: { yes?: boolean; token?: string; url?: string }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      if (!opts.yes) {
        const ok = await confirm({
          message: c.warn(`Delete project ${c.bold(id)}? This cannot be undone.`),
          default: false,
        });
        if (!ok) { console.log(c.dim('Aborted.')); return; }
      }

      const s = spin('Deleting project…');
      try {
        await client.services.deleteProject(id);
        s.succeed(c.success('Project deleted'));
        console.log();
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
