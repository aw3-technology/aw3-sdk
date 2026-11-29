import { Command } from 'commander';
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

export function registerAlerts(program: Command): void {
  const cmd = program.command('alerts').description('Manage alert rules and view firings');

  // ── alerts list ───────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List alert rules for the org')
    .option('--limit <n>',    'Max results', '50')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { limit: string; token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching alert rules…');
      try {
        const result = await rawRequest<{ rules?: any[]; data?: any[] }>(
          'GET', '/alert-rules', overrides, undefined, { limit: opts.limit },
        );
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Alert rules'));
        console.log();
        printTable(
          ['ID', 'NAME', 'METRIC', 'CONDITION', 'STATUS', 'UPDATED'],
          (result.rules ?? result.data ?? []).map((r: any) => [
            c.id((r.id ?? '').slice(0, 8)),
            c.bold(r.name ?? ''),
            r.metricName ?? r.metric ?? '',
            `${r.condition ?? r.operator ?? ''} ${r.threshold ?? ''}`,
            statusColor(r.enabled ? 'ACTIVE' : 'INACTIVE'),
            fmtDate(r.updatedAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── alerts get ────────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get details for an alert rule')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching alert rule…');
      try {
        // There is no GET /alert-rules/:id; find it in the list (full ID or prefix).
        const all = await rawRequest<{ rules?: any[] }>('GET', '/alert-rules', overrides);
        const rule = (all.rules ?? []).find((r: any) => r.id === id || r.id?.startsWith(id));
        if (!rule) throw new Error(`No alert rule ${id}`);
        if (opts.json) jsonOut(rule);
        s?.succeed(c.success('Alert rule'));
        console.log();
        console.log('  ' + c.dim('ID:       ') + c.id(rule.id));
        console.log('  ' + c.dim('Name:     ') + c.bold(rule.name));
        console.log('  ' + c.dim('Metric:   ') + (rule.metricName ?? rule.metric));
        console.log('  ' + c.dim('Condition:') + ` ${rule.condition ?? rule.operator} ${rule.threshold}`);
        console.log('  ' + c.dim('Window:   ') + `${rule.windowMinutes ?? '?'}m`);
        console.log('  ' + c.dim('Severity: ') + (rule.severity ?? 'warning'));
        console.log('  ' + c.dim('Status:   ') + statusColor(rule.enabled ? 'ACTIVE' : 'INACTIVE'));
        if (rule.description) console.log('  ' + c.dim('Desc:     ') + rule.description);
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── alerts create ─────────────────────────────────────────────────────────────

  cmd
    .command('create')
    .description('Create a new alert rule')
    .requiredOption('--name <name>',         'Rule name')
    .requiredOption('--metric <metric>',     'Metric to watch (e.g. deployment_failure_rate)')
    .requiredOption('--operator <op>',       'Comparison operator: gt | lt | gte | lte | eq')
    .requiredOption('--threshold <n>',       'Threshold value')
    .option('--window <minutes>',            'Evaluation window in minutes (default: 60)', '60')
    .option('--severity <level>',            'Severity: critical | warning | info (default: warning)', 'warning')
    .option('--service <id>',               'Scope to a specific service ID')
    .option('--token <token>',              'API token (overrides config/env)')
    .option('--url <url>',                  'API base URL (overrides config/env)')
    .option('--json',                       'Output raw JSON')
    .action(async (opts: {
      name: string; metric: string; operator: string; threshold: string;
      window: string; severity: string; service?: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Creating alert rule…');
      try {
        const res = await rawRequest<any>('POST', '/alert-rules', overrides, {
          name:           opts.name,
          metricName:     opts.metric,
          condition:      opts.operator,
          threshold:      parseFloat(opts.threshold),
          windowMinutes:  parseInt(opts.window, 10),
          severity:       opts.severity,
          serviceId:      opts.service,
        });
        const rule = res?.rule ?? res;
        if (opts.json) jsonOut(rule);
        s?.succeed(c.success('Alert rule created'));
        console.log();
        console.log('  ' + c.dim('ID:   ') + c.id(rule.id));
        console.log('  ' + c.dim('Name: ') + c.bold(rule.name));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── alerts delete ─────────────────────────────────────────────────────────────

  cmd
    .command('delete <id>')
    .description('Delete an alert rule')
    .option('-y, --yes',      'Skip confirmation')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (id: string, opts: { yes?: boolean; token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = spin(`Deleting alert rule ${c.id(id)}…`);
      try {
        await rawRequest<void>('DELETE', `/alert-rules/${id}`, overrides);
        s.succeed(c.success('Alert rule deleted'));
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── alerts firings ────────────────────────────────────────────────────────────

  cmd
    .command('firings')
    .description('List recent alert firings (last 7 days)')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching alert firings…');
      try {
        const result = await rawRequest<{ firings?: any[]; data?: any[] }>('GET', '/alert-rules/firings', overrides);
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Alert firings'));
        console.log();
        printTable(
          ['ID', 'RULE', 'VALUE', 'SEVERITY', 'STATUS', 'FIRED AT'],
          (result.firings ?? result.data ?? []).map((f: any) => [
            c.id((f.id ?? '').slice(0, 8)),
            c.bold(f.rule?.name ?? f.alertRuleName ?? f.ruleId ?? ''),
            String(f.value ?? ''),
            f.rule?.severity ?? f.severity ?? '',
            statusColor(f.resolvedAt ? 'RESOLVED' : 'ACTIVE'),
            fmtDate(f.firedAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
