import { Command } from 'commander';
import { confirm } from '@inquirer/prompts';
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

// Drift detection is org-wide: POST /drift/scan compares AW3's records with what the
// provider accounts actually run and stores a report; reports are reconciled by ID.

type DriftResource = {
  kind: 'ghost' | 'missing' | 'drifted' | 'ok';
  serviceId?: string;
  serviceName?: string;
  provider: string;
  region: string;
  providerDeploymentId?: string;
  details?: Record<string, unknown>;
};

function kindColor(kind: string): string {
  if (kind === 'ok') return c.success(kind);
  if (kind === 'drifted') return c.warn(kind);
  return c.error(kind);
}

function printResources(resources: DriftResource[]): void {
  const notOk = resources.filter((r) => r.kind !== 'ok');
  if (notOk.length === 0) return;
  printTable(
    ['KIND', 'SERVICE', 'PROVIDER', 'REGION', 'DETAILS'],
    notOk.map((r) => [
      kindColor(r.kind),
      c.bold(r.serviceName ?? r.serviceId ?? r.providerDeploymentId ?? '—'),
      r.provider,
      r.region,
      c.dim(r.details ? JSON.stringify(r.details).slice(0, 60) : ''),
    ]),
  );
}

export function registerDrift(program: Command): void {
  const cmd = program.command('drift').description('Infrastructure drift detection');

  // ── drift list ────────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List drift scan reports for the org')
    .option('--limit <n>',    'Max results (default: 20, max: 100)', '20')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { limit: string; token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching drift reports…');
      try {
        const result = await rawRequest<{ data: any[]; summary?: any }>(
          'GET', '/drift/reports', overrides, undefined, { limit: opts.limit },
        );
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Drift reports'));
        console.log();
        const sum = result.summary;
        if (sum) {
          const issues = (sum.totalGhosts ?? 0) + (sum.totalMissing ?? 0) + (sum.totalDrifted ?? 0);
          console.log(issues === 0
            ? c.success('  ✔ No drift in the latest scans')
            : c.warn(`  ⚠  ${sum.totalDrifted ?? 0} drifted, ${sum.totalMissing ?? 0} missing, ${sum.totalGhosts ?? 0} ghost resource(s)`));
          console.log(c.dim(`  Last scan: ${sum.lastScannedAt ? fmtDate(sum.lastScannedAt) : 'never — run `aw3 drift check`'}`));
          console.log();
        }
        printTable(
          ['REPORT', 'SCANNED', 'DRIFTED', 'MISSING', 'GHOST', 'OK'],
          (result.data ?? []).map((r: any) => [
            c.id(String(r.id ?? '').slice(0, 8)),
            fmtDate(r.scannedAt),
            String(r.driftedCount ?? 0),
            String(r.missingCount ?? 0),
            String(r.ghostCount ?? 0),
            String(r.okCount ?? 0),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── drift check ───────────────────────────────────────────────────────────────

  cmd
    .command('check [providerAccountId]')
    .description('Run a drift scan now (whole org, or one provider account) — admin role')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (providerAccountId: string | undefined, opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Running drift scan…');
      try {
        const result = await rawRequest<any>('POST', '/drift/scan', overrides,
          providerAccountId ? { providerAccountId } : {});
        if (opts.json) jsonOut(result);
        const sum = result.summary ?? {};
        const issues = (sum.driftedCount ?? 0) + (sum.missingCount ?? 0) + (sum.ghostCount ?? 0);
        if (issues > 0) {
          s?.warn(c.warn(`Drift detected — ${sum.driftedCount ?? 0} drifted, ${sum.missingCount ?? 0} missing, ${sum.ghostCount ?? 0} ghost`));
        } else {
          s?.succeed(c.success(`No drift detected (${sum.okCount ?? 0} resource(s) in sync)`));
        }
        console.log();
        printResources(result.resources ?? []);
        if (issues > 0) {
          console.log(c.dim(`\n  Reconcile with: aw3 drift remediate ${result.reportId}\n`));
        }
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── drift remediate ───────────────────────────────────────────────────────────

  cmd
    .command('remediate <reportId>')
    .description('Reconcile the drifted/missing resources of a drift report — admin role')
    .option('--dry-run',      'Show what would be reconciled without applying')
    .option('-y, --yes',      'Skip confirmation')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (reportId: string, opts: {
      dryRun?: boolean; yes?: boolean;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      try {
        if (opts.dryRun || (!opts.yes && !opts.json)) {
          const report = await rawRequest<any>('GET', `/drift/reports/${reportId}`, overrides);
          const pending = (report.resources ?? []).filter((r: DriftResource) => r.kind === 'drifted' || r.kind === 'missing');
          if (opts.dryRun && opts.json) jsonOut(pending);
          console.log(c.info(`${pending.length} resource(s) would be reconciled`));
          printResources(pending);
          if (opts.dryRun) return;
          if (pending.length === 0) return;
          const ok = await confirm({ message: 'Reconcile these resources?', default: false });
          if (!ok) { console.log(c.dim('Aborted.')); return; }
        }

        const s = opts.json ? null : spin(`Reconciling report ${c.id(reportId.slice(0, 8))}…`);
        const result = await rawRequest<any>('POST', `/drift/reports/${reportId}/reconcile`, overrides);
        if (opts.json) jsonOut(result);
        if ((result.errors ?? []).length > 0) {
          s?.warn(c.warn(result.message ?? 'Reconciled with errors'));
          for (const e of result.errors) console.log(c.dim('  ') + c.error(typeof e === 'string' ? e : JSON.stringify(e)));
          process.exitCode = 1;
        } else {
          s?.succeed(c.success(result.message ?? 'Remediation applied'));
        }
      } catch (err) {
        bail((err as Error).message);
      }
    });
}
