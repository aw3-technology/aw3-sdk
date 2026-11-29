import { Command } from 'commander';
import { confirm } from '@inquirer/prompts';

// Budgets are BudgetAlert rows: { id, name, projectId, budgetLimit, currentSpend, thresholds[] }.
const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v ?? 0)) || 0;
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, statusColor, fmtDate, fmtMoney, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

export function registerBudgets(program: Command): void {
  const cmd = program.command('budgets').description('Manage cloud spend budgets');

  // ── budgets list ──────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List budgets for the org')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching budgets…');
      try {
        const result = await rawRequest<{ data: any[] }>('GET', '/budgets', overrides);
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Budgets'));
        console.log();
        printTable(
          ['ID', 'NAME', 'LIMIT', 'SPENT', 'UTILIZATION', 'ALERTS AT'],
          (result.data ?? []).map((b: any) => {
            const limit = num(b.budgetLimit), spent = num(b.currentSpend);
            const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
            const utilColor = pct >= 90 ? c.error : pct >= 75 ? c.warn : c.success;
            return [
              c.id((b.id ?? '').slice(0, 8)),
              c.bold(b.name ?? c.dim('—')),
              fmtMoney(limit),
              fmtMoney(spent),
              utilColor(`${pct}%`),
              Array.isArray(b.thresholds) ? b.thresholds.join('/') + '%' : c.dim('—'),
            ];
          }),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── budgets get ───────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get budget details and current spend')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching budget…');
      try {
        const budget = await rawRequest<any>('GET', `/budgets/${id}`, overrides);
        // GET /budgets/:id/status recomputes current spend and the alert status.
        const status = await rawRequest<any>('GET', `/budgets/${id}/status`, overrides).catch(() => null);
        if (opts.json) jsonOut({ ...budget, status });
        s?.succeed(c.success('Budget'));
        console.log();
        const limit = num(budget.budgetLimit);
        const spent = num(status?.currentSpend ?? budget.currentSpend);
        const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
        const bar = '█'.repeat(Math.min(Math.round(pct / 5), 20)).padEnd(20, '░');
        const barColor = pct >= 90 ? c.error : pct >= 75 ? c.warn : c.success;
        console.log('  ' + c.dim('ID:        ') + c.id(budget.id));
        console.log('  ' + c.dim('Name:      ') + c.bold(budget.name ?? '—'));
        if (budget.projectId) console.log('  ' + c.dim('Project:   ') + c.id(budget.projectId));
        console.log('  ' + c.dim('Limit:     ') + fmtMoney(limit));
        console.log('  ' + c.dim('Spent:     ') + fmtMoney(spent));
        console.log('  ' + c.dim('Usage:     ') + barColor(`${bar} ${pct}%`));
        if (status?.status) console.log('  ' + c.dim('Status:    ') + statusColor(status.status));
        if (Array.isArray(budget.thresholds) && budget.thresholds.length) {
          console.log('  ' + c.dim('Alerts:    ') + budget.thresholds.join('%, ') + '%');
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── budgets create ────────────────────────────────────────────────────────────

  cmd
    .command('create')
    .description('Create a new spend budget')
    .requiredOption('--name <name>',       'Budget name')
    .requiredOption('--limit <amount>',    'Budget limit in USD (e.g. 500)')
    .option('--project <id>',             'Scope to a project (default: whole org)')
    .option('--alerts <pcts>',            'Alert thresholds as comma-separated whole percentages 1–100 (default: 50,80,100)')
    .option('--notify <emails>',          'Comma-separated emails to notify')
    .option('--token <token>',            'API token (overrides config/env)')
    .option('--url <url>',               'API base URL (overrides config/env)')
    .option('--json',                    'Output raw JSON')
    .action(async (opts: {
      name: string; limit: string;
      project?: string; alerts?: string; notify?: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const limit = parseFloat(opts.limit);
      if (isNaN(limit) || limit <= 0) bail('--limit must be a positive number (USD amount)');

      const thresholds = opts.alerts
        ? opts.alerts.split(',').map(n => Number(n.trim()))
        : undefined;
      if (thresholds && thresholds.some(n => !Number.isInteger(n) || n < 1 || n > 100)) {
        bail('--alerts must be whole percentages between 1 and 100 (e.g. 75,90,100)');
      }

      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Creating budget…');
      try {
        const budget = await rawRequest<any>('POST', '/budgets', overrides, {
          name:         opts.name,
          budgetLimit:  limit,
          projectId:    opts.project,
          thresholds,
          notifyEmails: opts.notify ? opts.notify.split(',').map(e => e.trim()).filter(Boolean) : undefined,
        });
        if (opts.json) jsonOut(budget);
        s?.succeed(c.success('Budget created'));
        console.log();
        console.log('  ' + c.dim('ID:    ') + c.id(budget.id));
        console.log('  ' + c.dim('Name:  ') + c.bold(budget.name));
        console.log('  ' + c.dim('Limit: ') + fmtMoney(limit));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── budgets delete ────────────────────────────────────────────────────────────

  cmd
    .command('delete <id>')
    .description('Delete a budget')
    .option('-y, --yes',      'Skip confirmation')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (id: string, opts: { yes?: boolean; token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      if (!opts.yes) {
        const ok = await confirm({ message: `Delete budget ${c.bold(id)}?`, default: false });
        if (!ok) { console.log(c.dim('Aborted.')); return; }
      }

      const s = spin(`Deleting budget ${c.id(id.slice(0, 8))}…`);
      try {
        await rawRequest<void>('DELETE', `/budgets/${id}`, overrides);
        s.succeed(c.success('Budget deleted'));
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
