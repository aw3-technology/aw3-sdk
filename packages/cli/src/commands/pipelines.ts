import { Command } from 'commander';
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

// Pipelines live under /pipeline-builder (there are no /pipelines/* CRUD routes).
// Single-object responses are wrapped as { data }.
const BASE = '/pipeline-builder';
const unwrap = (r: any) => (r && typeof r === 'object' && 'data' in r ? r.data : r);
const durationOf = (r: any): string => {
  if (!r?.startedAt || !r?.completedAt) return c.dim('—');
  return `${Math.round((new Date(r.completedAt).getTime() - new Date(r.startedAt).getTime()) / 1000)}s`;
};

export function registerPipelines(program: Command): void {
  const cmd = program.command('pipelines').description('Manage deployment pipelines');

  // ── pipelines list ────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List pipelines')
    .option('--service <id>', 'Filter by service ID')
    .option('--limit <n>',    'Max results (default: 20)', '20')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { service?: string; limit: string; token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching pipelines…');
      try {
        const result = await rawRequest<{ data: any[] }>('GET', BASE, overrides);
        const limit = Math.max(1, parseInt(opts.limit, 10) || 20);
        const rows = (result.data ?? [])
          .filter((p: any) => !opts.service || p.serviceId === opts.service)
          .slice(0, limit);
        if (opts.json) jsonOut(rows);
        s?.succeed(c.success(`Pipelines (${rows.length})`));
        console.log();
        printTable(
          ['ID', 'NAME', 'STAGES', 'RUNS', 'LAST RUN', 'STATUS'],
          rows.map((p: any) => [
            c.id((p.id ?? '').slice(0, 8)),
            c.bold(p.name ?? ''),
            String(Array.isArray(p.stages) ? p.stages.length : c.dim('—')),
            String(p.runCount ?? 0),
            p.lastRunAt ? fmtDate(p.lastRunAt) : c.dim('never'),
            p.latestRun?.status ? statusColor(p.latestRun.status) : c.dim('—'),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── pipelines get ─────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get pipeline details and stage definitions')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching pipeline…');
      try {
        const pipeline = unwrap(await rawRequest<any>('GET', `${BASE}/${id}`, overrides));
        if (opts.json) jsonOut(pipeline);
        s?.succeed(c.success('Pipeline'));
        console.log();
        console.log('  ' + c.dim('ID:      ') + c.id(pipeline.id));
        console.log('  ' + c.dim('Name:    ') + c.bold(pipeline.name));
        if (pipeline.description) console.log('  ' + c.dim('Desc:    ') + pipeline.description);
        console.log();
        if (pipeline.stages?.length) {
          console.log('  ' + c.bold('Stages:'));
          for (const stage of pipeline.stages) {
            const steps = (stage.steps ?? []).map((st: any) => st.name ?? st.type).join(', ');
            console.log(`    ${c.dim('→')} ${c.bold(stage.name)}  ${c.dim(`[${steps || stage.type}]`)}`);
          }
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── pipelines run ─────────────────────────────────────────────────────────────

  cmd
    .command('run <id>')
    .description('Trigger a pipeline run')
    .option('--token <token>',    'API token (overrides config/env)')
    .option('--url <url>',        'API base URL (overrides config/env)')
    .option('--json',             'Output raw JSON')
    .action(async (id: string, opts: {
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Starting pipeline run…');
      try {
        // The run route takes no body: it runs the pipeline's stored definition.
        const run = unwrap(await rawRequest<any>('POST', `${BASE}/${id}/run`, overrides, {}));
        if (opts.json) jsonOut(run);
        s?.succeed(c.success('Pipeline run started'));
        console.log();
        console.log('  ' + c.dim('Run ID:  ') + c.id(run.id));
        console.log('  ' + c.dim('Status:  ') + statusColor(run.status ?? 'pending'));
        console.log(c.dim(`\n  Monitor with: aw3 pipelines runs ${id}\n`));
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── pipelines runs ────────────────────────────────────────────────────────────

  cmd
    .command('runs <id>')
    .description('List runs for a pipeline')
    .option('--limit <n>',    'Max results (default: 10)', '10')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (id: string, opts: { limit: string; token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching pipeline runs…');
      try {
        const result = await rawRequest<{ data: any[] }>(
          'GET', `${BASE}/${id}/runs`, overrides, undefined,
          { limit: opts.limit },
        );
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Pipeline runs'));
        console.log();
        printTable(
          ['RUN ID', 'STATUS', 'TRIGGERED BY', 'DURATION', 'STARTED'],
          (result.data ?? []).map((r: any) => [
            c.id((r.id ?? '').slice(0, 8)),
            statusColor(r.status ?? ''),
            c.dim(String(r.triggeredBy ?? '').slice(0, 24)),
            durationOf(r),
            fmtDate(r.startedAt ?? r.createdAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── pipelines approve ─────────────────────────────────────────────────────────

  cmd
    .command('approve <pipelineId> <runId> <stageId>')
    .description('Approve (or reject) a pipeline approval gate')
    .option('--reject',        'Reject instead of approve')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (pipelineId: string, runId: string, stageId: string, opts: {
      reject?: boolean;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const action = opts.reject ? 'Rejecting' : 'Approving';
      const s = opts.json ? null : spin(`${action} stage ${c.id(stageId.slice(0, 8))}…`);
      try {
        const result = await rawRequest<any>(
          'POST', `${BASE}/${pipelineId}/runs/${runId}/stages/${stageId}/approve`,
          overrides, { approved: !opts.reject },
        );
        if (opts.json) jsonOut(result);
        if (opts.reject) {
          s?.succeed(c.warn('Stage rejected — pipeline will halt'));
        } else {
          s?.succeed(c.success('Stage approved — pipeline will continue'));
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── pipelines cancel ──────────────────────────────────────────────────────────

  cmd
    .command('cancel <pipelineId> <runId>')
    .description('Cancel an active pipeline run')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (pipelineId: string, runId: string, opts: { token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = spin(`Cancelling run ${c.id(runId.slice(0, 8))}…`);
      try {
        await rawRequest<void>(
          'POST', `${BASE}/${pipelineId}/runs/${runId}/cancel`, overrides, {},
        );
        s.succeed(c.success('Pipeline run cancelled'));
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
