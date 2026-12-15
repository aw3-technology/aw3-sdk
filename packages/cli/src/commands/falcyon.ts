import { Command } from 'commander';
import type { FalcyonScanResult, FalcyonVerdict } from '@aw3/sdk';
import { buildClient } from '../lib/client.js';
import { spin, c, printTable, fmtDate, bail, jsonOut } from '../lib/ui.js';

// Falcyon (falcyon.com) scores a repository's source code for security risk:
// 0–100, 85+ clear, 65+ review, 40+ risky, below 40 dangerous.
//
// `aw3 falcyon scan` exit codes: 0 clear/review, 1 risky/dangerous, 2 no result
// (Falcyon unavailable, or the request itself failed) — so CI can tell a failing
// score apart from a missing one.

/** Like `bail`, but exits 2: a failed scan request is "no result", not "risky". */
function bailNoResult(msg: string): never {
  console.error(c.error('✗') + '  ' + msg);
  process.exit(2);
}

function verdictColor(verdict: string | undefined): string {
  if (!verdict) return c.dim('—');
  if (verdict === 'clear') return c.success(verdict);
  if (verdict === 'review') return c.warn(verdict);
  return c.error(verdict);
}

function severityColor(severity: string): string {
  if (severity === 'critical' || severity === 'high') return c.error(severity);
  if (severity === 'medium') return c.warn(severity);
  return c.dim(severity);
}

/** Text from Falcyon (finding titles, reasons, package names) is printed without terminal control characters. */
function plain(text: string): string {
  return text.replace(/[\u0000-\u001f\u007f-\u009f]/g, '');
}

const FAILING: ReadonlySet<FalcyonVerdict> = new Set<FalcyonVerdict>(['risky', 'dangerous']);

function scanExitCode(result: FalcyonScanResult): number {
  if (result.status === 'unavailable') return 2;
  return FAILING.has(result.verdict) ? 1 : 0;
}

export function registerFalcyon(program: Command): void {
  const cmd = program.command('falcyon').description('Falcyon source-code security checks (falcyon.com)');

  // ── falcyon score ─────────────────────────────────────────────────────────────

  cmd
    .command('score <serviceId>')
    .description("Show the latest Falcyon score of a service's repository (never starts a scan)")
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (serviceId: string, opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching Falcyon score…');
      try {
        const result = await client.falcyon.getServiceScore(serviceId);
        if (opts.json) jsonOut(result);

        if (result.status === 'scanned') {
          s?.succeed(c.success('Falcyon score'));
          console.log();
          console.log('  ' + c.bold('Score:    ') + `${result.score}/100 ` + verdictColor(result.verdict));
          if (result.scannedAt) console.log('  ' + c.bold('Scanned:  ') + fmtDate(result.scannedAt));
          console.log('  ' + c.bold('Report:   ') + c.url(result.reportUrl));
        } else if (result.status === 'not_scanned') {
          s?.warn(c.warn('Not scanned yet'));
          console.log();
          console.log('  ' + c.bold('Scan it:  ') + c.url(result.scanUrl));
          console.log(c.dim(`  Or run: aw3 falcyon scan ${serviceId}`));
        } else {
          s?.warn(c.warn('Falcyon score unavailable'));
          console.log();
          console.log('  ' + plain(result.reason));
        }
        if (result.repoUrl) console.log('  ' + c.bold('Repo:     ') + c.dim(result.repoUrl));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── falcyon scan ──────────────────────────────────────────────────────────────

  cmd
    .command('scan <serviceId>')
    .description("Scan a service's repository now and wait for the score (member role). Exit 1 when risky/dangerous, 2 when there is no result")
    .option('--commit <sha>',  'Commit to scan (7–40 hex chars; default: latest deployed commit)')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (serviceId: string, opts: { commit?: string; token?: string; url?: string; json?: boolean }) => {
      if (opts.commit && !/^[0-9a-f]{7,40}$/i.test(opts.commit)) {
        bailNoResult('--commit must be a 7–40 character hex commit id');
      }
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bailNoResult((err as Error).message); }

      const s = opts.json ? null : spin('Scanning with Falcyon (up to 20 s)…');
      try {
        const result = await client.falcyon.scanService(serviceId, { commitSha: opts.commit });
        if (opts.json) {
          console.log(JSON.stringify(result, null, 2));
          process.exit(scanExitCode(result));
        }

        if (result.status === 'done') {
          const line = `Falcyon: ${result.score}/100 (${result.verdict})`;
          if (FAILING.has(result.verdict)) s?.fail(c.error(line));
          else if (result.verdict === 'review') s?.warn(c.warn(line));
          else s?.succeed(c.success(line));
          console.log();
          console.log('  ' + c.bold('Verdict:  ') + verdictColor(result.verdict));
          console.log('  ' + c.bold('Worst:    ') + (result.highestSeverity === 'none' ? c.dim('none') : severityColor(result.highestSeverity)));
          if (result.commit) console.log('  ' + c.bold('Commit:   ') + c.id(result.commit));
          if (result.defaultBranchOnly) console.log(c.dim('  (default branch: Falcyon scans specific commits on GitHub only)'));
          console.log('  ' + c.bold('Report:   ') + c.url(result.reportUrl));
          if (result.topFindings.length > 0) {
            console.log();
            printTable(
              ['SEVERITY', 'FINDING', 'COUNT'],
              result.topFindings.map((f) => [severityColor(f.severity), plain(f.title), String(f.count)]),
            );
          }
          console.log();
        } else {
          if (result.code === 'still_running') {
            s?.warn(c.warn('The scan is still running — try again in a minute'));
          } else {
            s?.warn(c.warn(`Falcyon has no result (${result.code})`));
          }
          console.log();
          console.log('  ' + plain(result.reason));
          if (result.reportUrl) console.log('  ' + c.bold('Report:   ') + c.url(result.reportUrl));
          console.log();
        }
        process.exitCode = scanExitCode(result);
      } catch (err) {
        s?.fail(c.error('Failed'));
        bailNoResult((err as Error).message);
      }
    });

  // ── falcyon sbom ──────────────────────────────────────────────────────────────

  cmd
    .command('sbom <deploymentId>')
    .description("Check the npm/PyPI packages in a deployment's SBOM against Falcyon")
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (deploymentId: string, opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Checking SBOM packages with Falcyon…');
      try {
        const result = await client.falcyon.checkSbom(deploymentId);
        if (opts.json) jsonOut(result);

        const scanned = result.results.filter((r) => r.scanned);
        if (result.flagged > 0) s?.warn(c.warn(`${result.flagged} package(s) rated risky or dangerous`));
        else s?.succeed(c.success(`No flagged packages (${scanned.length} of ${result.results.length} scanned by Falcyon)`));
        console.log();

        // Flagged first, then the rest of the scanned ones; unscanned are summarised.
        const rank = (v: string | undefined) => (v === 'dangerous' ? 0 : v === 'risky' ? 1 : v === 'review' ? 2 : 3);
        const rows = [...scanned].sort((a, b) => rank(a.verdict) - rank(b.verdict));
        if (rows.length > 0) {
          printTable(
            ['PACKAGE', 'VERSION', 'ECOSYSTEM', 'SCORE', 'VERDICT'],
            rows.map((r) => [c.bold(plain(r.name)), plain(r.version), r.ecosystem, r.score === undefined ? '—' : String(r.score), verdictColor(r.verdict)]),
          );
          console.log();
        }
        const notScanned = result.results.length - scanned.length;
        if (notScanned > 0) console.log(c.dim(`  ${notScanned} package(s) not scanned by Falcyon yet`));
        if (result.skipped > 0) console.log(c.dim(`  ${result.skipped} package(s) skipped (only npm and PyPI are checked)`));
        if (result.truncated) console.log(c.dim('  The SBOM is large: only the first packages were checked'));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
