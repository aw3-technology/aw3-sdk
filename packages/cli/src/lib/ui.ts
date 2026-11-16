import chalk from 'chalk';
import ora, { type Ora } from 'ora';

// Strip ANSI escape codes to get visible string length
const ANSI_RE = /\x1B\[[0-9;]*[mGKHFJ]/g;
const visLen = (s: string) => s.replace(ANSI_RE, '').length;

// ── Color aliases ─────────────────────────────────────────────────────────────

export const c = {
  success: (s: string) => chalk.green(s),
  error:   (s: string) => chalk.red(s),
  warn:    (s: string) => chalk.yellow(s),
  info:    (s: string) => chalk.cyan(s),
  dim:     (s: string) => chalk.dim(s),
  bold:    (s: string) => chalk.bold(s),
  url:     (s: string) => chalk.underline.cyan(s),
  id:      (s: string) => chalk.hex('#888')(s),
  muted:   (s: string) => chalk.gray(s),
  purple:  (s: string) => chalk.hex('#a855f7')(s),
};

// ── Status coloring ───────────────────────────────────────────────────────────

const GREEN_STATUSES  = new Set(['RUNNING','SUCCESS','COMPLETED','ACTIVE','HEALTHY','APPLIED','VERIFIED']);
const RED_STATUSES    = new Set(['FAILED','ERROR','UNHEALTHY','EXPIRED','CRITICAL']);
const YELLOW_STATUSES = new Set(['PENDING','BUILDING','DEPLOYING','DEGRADED','PENDING_VERIFICATION','EXPIRING']);
const DIM_STATUSES    = new Set(['CANCELLED','ROLLED_BACK','DISMISSED','INACTIVE','UNKNOWN']);

export function statusColor(status: string): string {
  const s = status.toUpperCase();
  if (GREEN_STATUSES.has(s))  return chalk.green(status);
  if (RED_STATUSES.has(s))    return chalk.red(status);
  if (YELLOW_STATUSES.has(s)) return chalk.yellow(status);
  if (DIM_STATUSES.has(s))    return chalk.dim(status);
  return status;
}

export function impactColor(impact: string): string {
  const s = impact.toLowerCase();
  if (s === 'critical') return chalk.red.bold(impact);
  if (s === 'high')     return chalk.red(impact);
  if (s === 'medium')   return chalk.yellow(impact);
  return chalk.dim(impact);
}

export function sslColor(status: string): string {
  if (status === 'active')   return chalk.green(status);
  if (status === 'failed')   return chalk.red(status);
  if (status === 'expiring') return chalk.yellow(status);
  if (status === 'expired')  return chalk.red.dim(status);
  return chalk.dim(status);
}

// ── Spinner ───────────────────────────────────────────────────────────────────

export function spin(text: string): Ora {
  return ora({ text, spinner: 'dots' }).start();
}

// ── Table printer ─────────────────────────────────────────────────────────────

export function printTable(headers: string[], rows: (string | number)[][]): void {
  if (rows.length === 0) {
    console.log(c.dim('  (no results)'));
    return;
  }

  const cols = headers.length;
  const widths: number[] = headers.map(h => h.length);

  for (const row of rows) {
    for (let i = 0; i < cols; i++) {
      const len = visLen(String(row[i] ?? ''));
      if (len > widths[i]) widths[i] = len;
    }
  }

  const pad = (s: string, w: number): string =>
    s + ' '.repeat(Math.max(0, w - visLen(s)));

  const totalWidth = widths.reduce((a, w) => a + w + 2, -2);
  const divider = c.dim('─'.repeat(Math.max(totalWidth, 0)));

  console.log(divider);
  console.log(headers.map((h, i) => pad(chalk.bold(h), widths[i])).join('  '));
  console.log(divider);
  for (const row of rows) {
    console.log(row.map((cell, i) => pad(String(cell ?? ''), widths[i])).join('  '));
  }
  console.log(divider);
}

// ── Formatting helpers ────────────────────────────────────────────────────────

export function fmtDate(iso: string | undefined | null): string {
  if (!iso) return c.dim('—');
  return new Date(iso).toLocaleString();
}

export function fmtDateShort(iso: string | undefined | null): string {
  if (!iso) return c.dim('—');
  return new Date(iso).toLocaleDateString();
}

export function fmtMoney(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
}

export function fmtPct(n: number): string {
  if (!isFinite(n) || isNaN(n)) return '—';
  return `${Math.max(0, n).toFixed(1)}%`;
}

export function truncate(s: string, max: number): string {
  if (max < 1) return '';
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

// ── Error bail ────────────────────────────────────────────────────────────────

export function bail(msg: string): never {
  console.error(c.error('✗') + '  ' + msg);
  process.exit(1);
}

// ── JSON output helper ────────────────────────────────────────────────────────

export function jsonOut(data: unknown): never {
  console.log(JSON.stringify(data, null, 2));
  process.exit(0);
}
