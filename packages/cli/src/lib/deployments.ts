import type { AW3Client, Deployment } from '@aw3/sdk';
import type { Ora } from 'ora';
import { c, statusColor, fmtDate, bail } from './ui.js';

/** API deployment statuses are lowercase: pending | building | deploying | active | failed | cancelled | rollback. */
const TERMINAL = new Set(['active', 'failed', 'cancelled', 'rollback', 'error']);
const FAILED   = new Set(['failed', 'cancelled', 'error']);
const POLL_MS = 2_000;
const MAX_POLL_MS = 30 * 60 * 1_000;
const MAX_CONSECUTIVE_ERRORS = 10;

export const isFailedStatus = (status: string): boolean => FAILED.has(status.toLowerCase());

/** Poll until every deployment reaches a terminal status (or time out). */
export async function waitForDeployments(
  client: AW3Client,
  ids: string[],
  s: Ora | null,
): Promise<Deployment[]> {
  const deadline = Date.now() + MAX_POLL_MS;
  const latest = new Map<string, Deployment>();
  let consecutiveErrors = 0;

  for (;;) {
    try {
      for (const id of ids) {
        const prev = latest.get(id);
        if (prev && TERMINAL.has(prev.status.toLowerCase())) continue;
        latest.set(id, await client.deployments.get(id));
      }
      consecutiveErrors = 0;
    } catch (pollErr) {
      consecutiveErrors++;
      if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
        s?.fail(c.error('Lost contact with API after multiple retries'));
        bail(`Poll failed: ${(pollErr as Error).message}`);
      }
    }

    const all = ids.map((id) => latest.get(id)).filter((d): d is Deployment => !!d);
    if (all.length === ids.length && all.every((d) => TERMINAL.has(d.status.toLowerCase()))) return all;
    if (s && all.length) s.text = `Status: ${all.map((d) => statusColor(d.status)).join(', ')}`;

    if (Date.now() > deadline) {
      s?.warn(`Timed out after ${MAX_POLL_MS / 60_000} min — deployment may still be running`);
      console.log(c.dim(`  Check the dashboard for deployment(s) ${ids.join(', ')}`));
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
}

export function printDeployment(d: Deployment): void {
  console.log('  ' + c.dim('ID:      ') + c.id(d.id));
  console.log('  ' + c.dim('Status:  ') + statusColor(d.status));
  if (d.commitSha)   console.log('  ' + c.dim('Commit:  ') + c.muted(d.commitSha.slice(0, 8)));
  if (d.deployUrl)   console.log('  ' + c.dim('URL:     ') + c.url(d.deployUrl));
  if (d.completedAt) console.log('  ' + c.dim('Finished:') + ' ' + fmtDate(d.completedAt));
  if (isFailedStatus(d.status) && d.buildLog) {
    console.log('  ' + c.dim('Log:     ') + c.error(d.buildLog.split('\n').filter(Boolean).slice(-1)[0] ?? ''));
  }
}
