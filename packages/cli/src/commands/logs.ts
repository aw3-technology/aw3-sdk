import type { Command } from 'commander';
import type { LogEntry } from '@aw3/sdk';
import type { AW3Config } from '../lib/config.js';
import { buildClient } from '../lib/client.js';
import { c, bail, jsonOut } from '../lib/ui.js';

function levelColor(level: string, msg: string): string {
  switch (level.toLowerCase()) {
    case 'error': return c.error(msg);
    case 'warn':  return c.warn(msg);
    case 'debug': return c.dim(msg);
    default:      return msg;
  }
}

function printEntry(entry: LogEntry): void {
  const t     = new Date(entry.timestamp ?? Date.now());
  const ts    = isNaN(t.getTime()) ? String(entry.timestamp) : t.toISOString();
  const level = String(entry.level ?? 'info').toUpperCase().padEnd(5);
  const line  = `${c.dim(ts)} ${c.info(`[${level}]`)} ${levelColor(String(entry.level ?? 'info'), String(entry.message ?? ''))}`;
  console.log(line);
}

export function registerLogs(program: Command): void {
  program
    .command('logs')
    .description('Fetch or stream logs for a deployment')
    .requiredOption('--deployment <id>', 'Deployment ID')
    .option('--follow',        'Continuously stream until deployment reaches a terminal state', false)
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON (single fetch only)')
    .action(async (opts: {
      deployment: string;
      follow: boolean;
      token?: string;
      url?: string;
      json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      let client: ReturnType<typeof buildClient>;
      try {
        client = buildClient(overrides);
      } catch (err) {
        bail((err as Error).message);
      }

      try {
        if (opts.follow) {
          const ac = new AbortController();
          process.on('SIGINT', () => { ac.abort(); process.exit(0); });
          await client.deployments.streamLogs(opts.deployment, printEntry, ac.signal);
        } else {
          const result = await client.deployments.getLogs(opts.deployment);

          if (opts.json) {
            jsonOut(result);
          }

          if (!result.logs.trim()) {
            console.log(c.dim('(no logs yet)'));
            return;
          }

          for (const line of result.logs.split('\n').filter(Boolean)) {
            let entry: LogEntry;
            try {
              const parsed = JSON.parse(line) as LogEntry;
              // Validate required fields; fall back to plain-text entry if any are missing
              if (
                typeof parsed.timestamp !== 'string' ||
                typeof parsed.level     !== 'string' ||
                typeof parsed.message   !== 'string'
              ) {
                throw new Error('missing required LogEntry fields');
              }
              entry = parsed;
            } catch {
              entry = {
                timestamp:    new Date().toISOString(),
                level:        'info',
                message:      line,
                deploymentId: opts.deployment,
              };
            }
            printEntry(entry);
          }

          console.log();
          console.log(c.dim('Deployment status: ') + result.status);
        }
      } catch (err) {
        bail(`Failed to fetch logs: ${(err as Error).message}`);
      }
    });
}
