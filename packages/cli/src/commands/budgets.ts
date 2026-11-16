import { Command } from 'commander';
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
          ['ID', 'NAME', 'LIMIT', 'SPENT', 'UTILIZATION', 'STATUS'],
          (result.data ?? []).map((b: any) => {
            const pct = b.limitAmount > 0
              ? Math.round((b.spentAmount / b.limitAmount) * 100)
              : 0;
            const utilColor = pct >= 90 ? c.error : pct >= 75 ? c.warn : c.success;
            return [
              c.id((b.id ?? '').slice(0, 8)),
              c.bold(b.name ?? ''),
              fmtMoney(b.limitAmount ?? 0),
              fmtMoney(b.spentAmount ?? 0),
              utilColor(`${pct}%`),
              statusColor(b.status ?? 'ACTIVE'),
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
        if (opts.json) jsonOut(budget);
        s?.succeed(c.success('Budget'));
        console.log();
        const pct = budget.limitAmount > 0
          ? Math.round((budget.spentAmount / budget.limitAmount) * 100)
          : 0;
        const bar = '█'.repeat(Math.min(Math.round(pct / 5), 20)).padEnd(20, '░');
        const barColor = pct >= 90 ? c.error : pct >= 75 ? c.warn : c.success;
        console.log('  ' + c.dim('ID:        ') + c.id(budget.id));
        console.log('  ' + c.dim('Name:      ') + c.bold(budget.name));
        console.log('  ' + c.dim('Limit:     ') + fmtMoney(budget.limitAmount ?? 0));
        console.log('  ' + c.dim('Spent:     ') + fmtMoney(budget.spentAmount ?? 0));
        console.log('  ' + c.dim('Usage:     ') + barColor(`${bar} ${pct}%`));
        console.log('  ' + c.dim('Period:    ') + (budget.period ?? 'monthly'));
        console.log('  ' + c.dim('Status:    ') + statusColor(budget.status ?? 'ACTIVE'));
        if (budget.alertThresholds?.length) {
          console.log('  ' + c.dim('Alerts:    ') + budget.alertThresholds.join('%, ') + '%');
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
    .option('--period <period>',           'Billing period: monthly | quarterly | annual (default: monthly)', 'monthly')
    .option('--service <id>',             'Scope to a specific service')
    .option('--provider <slug>',          'Scope to a specific provider (e.g. aws)')
    .option('--alerts <pcts>',            'Alert thresholds as comma-separated percentages (e.g. 75,90,100)')
    .option('--token <token>',            'API token (overrides config/env)')
    .option('--url <url>',               'API base URL (overrides config/env)')
    .option('--json',                    'Output raw JSON')
    .action(async (opts: {
      name: string; limit: string; period: string;
      service?: string; provider?: string; alerts?: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const limit = parseFloat(opts.limit);
      if (isNaN(limit) || limit <= 0) bail('--limit must be a positive number (USD amount)');

      const alertThresholds = opts.alerts
        ? opts.alerts.split(',').map(n => parseFloat(n.trim())).filter(n => !isNaN(n))
        : undefined;

      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Creating budget…');
      try {
        const budget = await rawRequest<any>('POST', '/budgets', overrides, {
          name:             opts.name,
          limitAmount:      limit,
          period:           opts.period,
          serviceId:        opts.service,
          provider:         opts.provider,
          alertThresholds,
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
    .option('--yes, -y',      'Skip confirmation')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (id: string, opts: { yes?: boolean; token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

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
