import { Command } from 'commander';
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

export function registerPipelines(program: Command): void {
  const cmd = program.command('pipelines').description('Manage deployment pipelines');

  // ── pipelines list ────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List pipelines')
    .option('--project <id>', 'Filter by project ID')
    .option('--limit <n>',    'Max results (default: 20)', '20')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { project?: string; limit: string; token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching pipelines…');
      try {
        const result = await rawRequest<{ data: any[] }>(
          'GET', '/pipelines', overrides, undefined,
          { projectId: opts.project, limit: opts.limit },
        );
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Pipelines'));
        console.log();
        printTable(
          ['ID', 'NAME', 'STAGES', 'LAST RUN', 'STATUS'],
          (result.data ?? []).map((p: any) => [
            c.id((p.id ?? '').slice(0, 8)),
            c.bold(p.name ?? ''),
            String(p.stages?.length ?? p.stageCount ?? c.dim('—')),
            p.lastRunAt ? fmtDate(p.lastRunAt) : c.dim('never'),
            p.lastRunStatus ? statusColor(p.lastRunStatus) : c.dim('—'),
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
        const pipeline = await rawRequest<any>('GET', `/pipelines/${id}`, overrides);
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
    .option('--commit <sha>',     'Commit SHA')
    .option('--branch <branch>',  'Branch name')
    .option('--message <msg>',    'Run trigger message')
    .option('--token <token>',    'API token (overrides config/env)')
    .option('--url <url>',        'API base URL (overrides config/env)')
    .option('--json',             'Output raw JSON')
    .action(async (id: string, opts: {
      commit?: string; branch?: string; message?: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Starting pipeline run…');
      try {
        const run = await rawRequest<any>('POST', `/pipelines/${id}/run`, overrides, {
          commitSha:     opts.commit,
          branch:        opts.branch,
          triggerMessage: opts.message,
        });
        if (opts.json) jsonOut(run);
        s?.succeed(c.success('Pipeline run started'));
        console.log();
        console.log('  ' + c.dim('Run ID:  ') + c.id(run.id));
        console.log('  ' + c.dim('Status:  ') + statusColor(run.status ?? 'RUNNING'));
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
          'GET', `/pipelines/${id}/runs`, overrides, undefined,
          { limit: opts.limit },
        );
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Pipeline runs'));
        console.log();
        printTable(
          ['RUN ID', 'STATUS', 'TRIGGER', 'DURATION', 'STARTED'],
          (result.data ?? []).map((r: any) => [
            c.id((r.id ?? '').slice(0, 8)),
            statusColor(r.status ?? ''),
            c.dim((r.triggerMessage ?? r.commitSha ?? r.trigger ?? '').slice(0, 24)),
            r.durationMs ? `${Math.round(r.durationMs / 1000)}s` : c.dim('—'),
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
    .option('--reason <text>', 'Optional approval/rejection reason')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (pipelineId: string, runId: string, stageId: string, opts: {
      reject?: boolean; reason?: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const action = opts.reject ? 'Rejecting' : 'Approving';
      const s = opts.json ? null : spin(`${action} stage ${c.id(stageId.slice(0, 8))}…`);
      try {
        const result = await rawRequest<any>(
          'POST', `/pipelines/${pipelineId}/runs/${runId}/stages/${stageId}/approve`,
          overrides, { approved: !opts.reject, reason: opts.reason },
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
          'POST', `/pipelines/${pipelineId}/runs/${runId}/cancel`, overrides,
        );
        s.succeed(c.success('Pipeline run cancelled'));
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
