import { Command } from 'commander';
import { confirm } from '@inquirer/prompts';
import { buildClient } from '../lib/client.js';
import { spin, c, printTable, impactColor, fmtDateShort, fmtMoney, bail, jsonOut, truncate } from '../lib/ui.js';

function typeColor(type: string): string {
  switch (type) {
    case 'cost':        return c.success(type);
    case 'performance': return c.info(type);
    case 'reliability': return c.warn(type);
    case 'security':    return c.error(type);
    default:            return type;
  }
}

function statusBadge(status: string): string {
  if (status === 'applied')   return c.success('applied');
  if (status === 'dismissed') return c.dim('dismissed');
  return c.warn('pending');
}

export function registerRecs(program: Command): void {
  const cmd = program.command('recs').description('Manage AI recommendations');

  // ── recs list ─────────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List AI recommendations')
    .option('--project <id>',   'Filter by project ID')
    .option('--token <token>',  'API token (overrides config/env)')
    .option('--url <url>',      'API base URL (overrides config/env)')
    .option('--json',           'Output raw JSON')
    .action(async (opts: { project?: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching recommendations…');
      try {
        const result = await client.deployments.listRecommendations(opts.project);
        const recs   = Array.isArray(result) ? result : result.data ?? [];

        if (opts.json) jsonOut(recs);

        s?.succeed(c.success(`${recs.length} recommendation(s)`));
        console.log();

        printTable(
          ['ID', 'TYPE', 'IMPACT', 'TITLE', 'SAVINGS', 'STATUS'],
          recs.map(r => [
            c.id(r.id.slice(0, 8)),
            typeColor(r.type),
            impactColor(r.impact),
            truncate(r.title, 40),
            r.estimatedSavings != null ? c.success(fmtMoney(r.estimatedSavings)) : c.dim('—'),
            statusBadge(r.status),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── recs generate ─────────────────────────────────────────────────────────────

  cmd
    .command('generate')
    .description('Generate fresh AI recommendations for a project')
    .requiredOption('--project <id>', 'Project ID')
    .option('--token <token>',  'API token (overrides config/env)')
    .option('--url <url>',      'API base URL (overrides config/env)')
    .option('--json',           'Output raw JSON')
    .action(async (opts: { project: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Generating recommendations with AI…');
      try {
        const recs = await client.deployments.generateRecommendations(opts.project);

        if (opts.json) jsonOut(recs);

        s?.succeed(c.success(`${recs.length} recommendation(s) generated`));
        console.log();

        printTable(
          ['TYPE', 'IMPACT', 'TITLE', 'SAVINGS'],
          recs.map(r => [
            typeColor(r.type),
            impactColor(r.impact),
            truncate(r.title, 50),
            r.estimatedSavings != null ? c.success(fmtMoney(r.estimatedSavings)) : c.dim('—'),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── recs apply ────────────────────────────────────────────────────────────────

  cmd
    .command('apply <id>')
    .description('Apply a recommendation')
    .option('--yes',            'Skip confirmation')
    .option('--token <token>',  'API token (overrides config/env)')
    .option('--url <url>',      'API base URL (overrides config/env)')
    .option('--json',           'Output raw JSON')
    .action(async (id: string, opts: { yes?: boolean; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      if (!opts.yes && !opts.json) {
        const ok = await confirm({ message: `Apply recommendation ${c.bold(id)}?`, default: true });
        if (!ok) { console.log(c.dim('Aborted.')); return; }
      }

      const s = opts.json ? null : spin('Applying recommendation…');
      try {
        const rec = await client.deployments.applyRecommendation(id);

        if (opts.json) jsonOut(rec);

        s?.succeed(c.success(`Applied: ${rec.title}`));
        console.log();
        console.log('  ' + c.dim('Applied at: ') + fmtDateShort(rec.appliedAt));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── recs dismiss ──────────────────────────────────────────────────────────────

  cmd
    .command('dismiss <id>')
    .description('Dismiss a recommendation')
    .option('--token <token>',  'API token (overrides config/env)')
    .option('--url <url>',      'API base URL (overrides config/env)')
    .option('--json',           'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Dismissing recommendation…');
      try {
        const rec = await client.deployments.dismissRecommendation(id);

        if (opts.json) jsonOut(rec);

        s?.succeed(c.dim(`Dismissed: ${rec.title}`));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
