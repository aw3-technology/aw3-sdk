import { Command } from 'commander';
import type { CostBreakdownDimension } from '@aw3/sdk';
import { buildClient } from '../lib/client.js';
import { spin, c, printTable, fmtDateShort, fmtMoney, fmtPct, bail, jsonOut } from '../lib/ui.js';

export function registerCosts(program: Command): void {
  const cmd = program.command('costs').description('View cost data');

  // ── costs summary ─────────────────────────────────────────────────────────────

  cmd
    .command('summary')
    .description('Show cost summary by provider and category')
    .option('--from <date>',      'Period start (ISO date, e.g. 2026-01-01)')
    .option('--to <date>',        'Period end (ISO date)')
    .option('--token <token>',    'API token (overrides config/env)')
    .option('--url <url>',        'API base URL (overrides config/env)')
    .option('--json',             'Output raw JSON')
    .action(async (opts: {
      from?: string;
      to?: string;
      token?: string;
      url?: string;
      json?: boolean;
    }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching cost summary…');
      try {
        const summary = await client.costs.getSummary({ from: opts.from, to: opts.to });

        if (opts.json) jsonOut(summary);

        s?.succeed(c.success('Cost summary'));
        console.log();
        console.log(
          '  ' + c.bold('Total:  ') + c.success(fmtMoney(summary.totalAmount, summary.currency)) +
          c.dim(summary.periodStart || summary.periodEnd
            ? `  (${fmtDateShort(summary.periodStart)} – ${fmtDateShort(summary.periodEnd)})`
            : '  (all time)'),
        );
        if (summary.warning) console.log('  ' + c.warn(summary.warning));
        console.log();

        const safePct = (amount: number): string =>
          summary.totalAmount > 0
            ? fmtPct((amount / summary.totalAmount) * 100)
            : c.dim('—');

        // By provider
        const providerRows = Object.entries(summary.byProvider)
          .sort(([, a], [, b]) => (b as number) - (a as number))
          .map(([provider, amount]) => [
            c.bold(provider),
            fmtMoney(amount as number, summary.currency),
            safePct(amount as number),
          ]);

        if (providerRows.length) {
          console.log('  ' + c.bold('By Provider'));
          printTable(['PROVIDER', 'COST', '%'], providerRows);
          console.log();
        }

        // By category
        const categoryRows = Object.entries(summary.byCategory)
          .sort(([, a], [, b]) => (b as number) - (a as number))
          .map(([cat, amount]) => [
            c.dim(cat),
            fmtMoney(amount as number, summary.currency),
            safePct(amount as number),
          ]);

        if (categoryRows.length) {
          console.log('  ' + c.bold('By Category'));
          printTable(['CATEGORY', 'COST', '%'], categoryRows);
          console.log();
        }
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── costs breakdown ───────────────────────────────────────────────────────────

  cmd
    .command('breakdown')
    .description('Show cost breakdown grouped by a dimension')
    .option('--group-by <dim>',  'Group by: provider | category | service | project | environment', 'provider')
    .option('--from <date>',     'Period start (ISO date)')
    .option('--to <date>',       'Period end (ISO date)')
    .option('--token <token>',   'API token (overrides config/env)')
    .option('--url <url>',       'API base URL (overrides config/env)')
    .option('--json',            'Output raw JSON')
    .action(async (opts: {
      groupBy: string;
      from?: string;
      to?: string;
      token?: string;
      url?: string;
      json?: boolean;
    }) => {
      const validDims = ['provider', 'category', 'service', 'project', 'environment'];
      if (!validDims.includes(opts.groupBy)) {
        bail(`--group-by must be one of: ${validDims.join(', ')}`);
      }

      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching cost breakdown…');
      try {
        const breakdown = await client.costs.getBreakdown({
          groupBy: opts.groupBy as CostBreakdownDimension,
          from:    opts.from,
          to:      opts.to,
        });

        if (opts.json) jsonOut(breakdown);

        s?.succeed(c.success(`Cost breakdown by ${opts.groupBy}`));
        console.log();
        console.log(
          '  ' + c.bold('Total: ') + c.success(fmtMoney(breakdown.total, breakdown.rows[0]?.currency ?? 'USD')) +
          c.dim(breakdown.periodStart || breakdown.periodEnd
            ? `  (${fmtDateShort(breakdown.periodStart)} – ${fmtDateShort(breakdown.periodEnd)})`
            : '  (all time)'),
        );
        console.log();

        printTable(
          [opts.groupBy.toUpperCase(), 'COST', '%'],
          breakdown.rows.map(row => [
            c.bold(row.value),
            fmtMoney(row.amount, row.currency),
            fmtPct(row.pct),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
