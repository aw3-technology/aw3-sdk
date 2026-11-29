import type { LogEntry } from './types/common.js';

/** Shared terminal-status check (normalized to uppercase). */
const TERMINAL_STATUSES = new Set([
  // API statuses (lowercase in responses): active | failed | cancelled | rollback
  'ACTIVE', 'FAILED', 'CANCELLED', 'ROLLBACK', 'ERROR',
  // legacy aliases
  'RUNNING', 'ROLLED_BACK', 'COMPLETED', 'SUCCESS',
]);
const isTerminal = (s: string) => TERMINAL_STATUSES.has(s.toUpperCase());

/** #74: max poll duration — 30 minutes — to prevent indefinite hangs */
const MAX_POLL_MS = 30 * 60 * 1_000;
const POLL_INTERVAL_MS = 2_000;

/**
 * Stream live deployment logs using the SSE endpoint.
 * Falls back to polling getLogs if the SSE stream is unavailable.
 *
 * @param baseUrl     - API base URL (e.g. https://app.aw3.host/api)
 * @param token       - Bearer token for Authorization header
 * @param deploymentId - The deployment to stream logs for
 * @param getLogs     - Polling fallback: fetch stored build log
 * @param onLog       - Callback invoked for each log line received
 * @param signal      - Optional AbortSignal to cancel streaming early
 */
export async function streamDeploymentLogs(
  baseUrl: string,
  token: string,
  deploymentId: string,
  getLogs: (id: string) => Promise<{ logs: string; status: string }>,
  onLog: (entry: LogEntry) => void,
  signal?: AbortSignal,
): Promise<void> {
  const pollDeadline = Date.now() + MAX_POLL_MS;

  // Try SSE endpoint first
  const sseUrl = `${baseUrl}/deployments/${deploymentId}/logs/stream`;

  try {
    const res = await fetch(sseUrl, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
      signal,
    });

    if (res.ok && res.headers.get('content-type')?.includes('text/event-stream') && res.body) {
      // Parse SSE stream
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          // #72: explicitly handle SSE line types rather than silently skipping
          if (line === '' || line.startsWith(':')) {
            // blank lines are event separators; colon-prefixed lines are comments/keep-alives
            continue;
          }
          if (line.startsWith('event:') || line.startsWith('id:') || line.startsWith('retry:')) {
            // SSE field types that carry no log payload
            continue;
          }
          if (!line.startsWith('data:')) continue;
          // "data:" with or without a space after the colon
          const data = line.slice(5).replace(/^ /, '').trim();
          if (data === '[DONE]') return;
          try {
            const parsed = JSON.parse(data) as Partial<LogEntry> & { data?: unknown };
            // Server frames are adapter log entries, or control frames like
            // { event: 'timeout', data: '...' } with no level/message.
            const entry: LogEntry = {
              timestamp: parsed.timestamp ? String(parsed.timestamp) : new Date().toISOString(),
              level: (parsed.level as LogEntry['level']) ?? 'info',
              message: typeof parsed.message === 'string' ? parsed.message : String(parsed.data ?? data),
              deploymentId,
              ...(parsed.source ? { source: parsed.source } : {}),
            };
            onLog(entry);
            // #71: normalize before checking terminal status
            if (isTerminal(entry.message)) return;
          } catch {
            onLog({
              timestamp: new Date().toISOString(),
              level: 'info',
              message: data,
              deploymentId,
            });
          }
        }
      }
      return;
    }
  } catch (err) {
    // SSE not supported or unavailable — fall through to polling
    if (signal?.aborted) return;
  }

  // Fallback: poll getLogs until terminal status or deadline
  let seenLines = 0;

  for (;;) {
    if (signal?.aborted) return;

    // #74: bail out when the deployment is stuck beyond the max poll window
    if (Date.now() > pollDeadline) {
      onLog({
        timestamp: new Date().toISOString(),
        level: 'warn',
        message: `Log streaming timed out after ${MAX_POLL_MS / 60_000} minutes — deployment may still be running`,
        deploymentId,
      });
      return;
    }

    const result = await getLogs(deploymentId);
    const lines = result.logs.split('\n').filter(Boolean);
    const newLines = lines.slice(seenLines);
    seenLines = lines.length;

    for (const line of newLines) {
      let entry: LogEntry;
      try {
        entry = JSON.parse(line) as LogEntry;
      } catch {
        entry = {
          timestamp: new Date().toISOString(),
          level: 'info',
          message: line,
          deploymentId,
        };
      }
      onLog(entry);
    }

    // #71: normalize status before checking terminal
    if (isTerminal(result.status)) break;
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}
