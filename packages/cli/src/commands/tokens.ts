import { Command } from 'commander';
import { confirm } from '@inquirer/prompts';
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

const ALL_SCOPES = [
  'deployments:read',
  'deployments:write',
  'secrets:read',
  'secrets:write',
  'providers:read',
  'providers:write',
  'policies:read',
  'policies:write',
  'costs:read',
];

export function registerTokens(program: Command): void {
  const cmd = program.command('tokens').description('Manage API tokens');

  // ── tokens list ───────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List API tokens (values are never returned)')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching API tokens…');
      try {
        const result = await rawRequest<{ data: any[] }>('GET', '/api-tokens', overrides);
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('API tokens'));
        console.log();
        printTable(
          ['ID', 'NAME', 'PREFIX', 'SCOPES', 'LAST USED', 'EXPIRES'],
          (result.data ?? []).map((t: any) => [
            c.id((t.id ?? '').slice(0, 8)),
            c.bold(t.name ?? ''),
            t.prefix ? c.dim(t.prefix + '…') : c.dim('—'),
            (Array.isArray(t.scopes) ? t.scopes : []).join(', '),
            t.lastUsedAt ? fmtDate(t.lastUsedAt) : c.dim('never'),
            t.expiresAt ? fmtDate(t.expiresAt) : c.dim('never'),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── tokens create ─────────────────────────────────────────────────────────────

  cmd
    .command('create')
    .description('Create a new API token (value shown once)')
    .requiredOption('--name <name>',      'Token name (e.g. "github-actions-prod")')
    .requiredOption('--scopes <scopes>',  `Comma-separated scopes:\n    ${ALL_SCOPES.join(', ')}`)
    .option('--expires <days>',           'Expiry in days (1–365)')
    .option('--token <token>',            'API token (overrides config/env)')
    .option('--url <url>',               'API base URL (overrides config/env)')
    .option('--json',                    'Output raw JSON')
    .action(async (opts: {
      name: string; scopes: string; expires?: string;
      token?: string; url?: string; json?: boolean;
    }) => {
      const scopes = opts.scopes.split(',').map(s => s.trim()).filter(Boolean);
      const expiresInDays = opts.expires ? Number(opts.expires) : undefined;
      if (expiresInDays !== undefined && (!Number.isInteger(expiresInDays) || expiresInDays < 1 || expiresInDays > 365)) {
        bail('--expires must be a whole number of days between 1 and 365');
      }
      for (const s of scopes) {
        if (!ALL_SCOPES.includes(s)) bail(`Unknown scope "${s}". Valid scopes:\n  ${ALL_SCOPES.join('\n  ')}`);
      }

      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Creating API token…');
      try {
        const result = await rawRequest<any>('POST', '/api-tokens', overrides, {
          name:          opts.name,
          scopes,
          expiresInDays,
        });
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('API token created'));
        console.log();
        console.log('  ' + c.dim('ID:     ') + c.id(result.id));
        console.log('  ' + c.dim('Name:   ') + c.bold(result.name));
        console.log('  ' + c.dim('Scopes: ') + scopes.join(', '));
        if (result.token) {
          console.log();
          console.log('  ' + c.warn('Token (shown once — copy now):'));
          console.log('  ' + c.purple(result.token));
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── tokens revoke ─────────────────────────────────────────────────────────────

  cmd
    .command('revoke <id>')
    .description('Revoke an API token')
    .option('-y, --yes',      'Skip confirmation')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (id: string, opts: { yes?: boolean; token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      if (!opts.yes) {
        const ok = await confirm({ message: `Revoke API token ${c.bold(id)}? Anything using it stops working.`, default: false });
        if (!ok) { console.log(c.dim('Aborted.')); return; }
      }

      const s = spin(`Revoking token ${c.id(id.slice(0, 8))}…`);
      try {
        await rawRequest<void>('DELETE', `/api-tokens/${id}`, overrides);
        s.succeed(c.success('Token revoked'));
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
