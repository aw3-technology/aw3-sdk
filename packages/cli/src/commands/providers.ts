import { Command } from 'commander';
import { confirm } from '@inquirer/prompts';
import type { CloudProvider } from '@aw3/sdk';
import { buildClient } from '../lib/client.js';
import { spin, c, printTable, statusColor, fmtDate, bail, jsonOut } from '../lib/ui.js';

export function registerProviders(program: Command): void {
  const cmd = program.command('providers').description('Manage cloud provider accounts');

  // ── providers list ────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List registered provider accounts')
    .option('--limit <n>',     'Number of results', '25')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (opts: { limit: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const rawLimit = parseInt(opts.limit, 10);
      if (isNaN(rawLimit) || rawLimit < 1) bail(`--limit must be a positive integer (got "${opts.limit}")`);
      const limit = Math.min(rawLimit, 100);
      const s = opts.json ? null : spin('Fetching providers…');

      try {
        const result    = await client.providers.list({ limit });
        const providers = result.data ?? [];

        if (opts.json) jsonOut(providers);

        s?.succeed(c.success(`${providers.length} provider(s)`));
        console.log();

        printTable(
          ['ID', 'PROVIDER', 'NAME', 'STATUS', 'VERIFIED'],
          providers.map(p => [
            c.id(p.id.slice(0, 8)),
            c.bold(p.provider),
            p.displayName,
            statusColor(p.status),
            fmtDate(p.lastVerifiedAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── providers get ─────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get details for a provider account')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching provider…');
      try {
        const p = await client.providers.get(id);

        if (opts.json) jsonOut(p);

        s?.succeed(c.success(p.displayName));
        console.log();
        console.log('  ' + c.dim('ID:       ') + c.id(p.id));
        console.log('  ' + c.dim('Provider: ') + c.bold(p.provider));
        console.log('  ' + c.dim('Name:     ') + p.displayName);
        console.log('  ' + c.dim('Status:   ') + statusColor(p.status));
        if (Array.isArray(p.scopes) && p.scopes.length) {
          console.log('  ' + c.dim('Scopes:   ') + p.scopes.join(', '));
        }
        if (p.tags && Object.keys(p.tags).length) {
          console.log('  ' + c.dim('Tags:     ') + Object.entries(p.tags).map(([k, v]) => `${k}=${v}`).join(', '));
        }
        console.log('  ' + c.dim('Verified: ') + fmtDate(p.lastVerifiedAt));
        console.log('  ' + c.dim('Created:  ') + fmtDate(p.createdAt));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── providers create ──────────────────────────────────────────────────────────

  cmd
    .command('create')
    .description('Register a new cloud provider account')
    .requiredOption('--provider <name>',     'Provider type (e.g. aws, gcp, vercel)')
    .requiredOption('--name <displayName>',  'Display name for this account')
    .requiredOption('--credentials <json>',  'Credentials JSON string (will be encrypted at rest)')
    .option('--scopes <list>',               'Comma-separated scopes')
    .option('--token <token>',               'API token (overrides config/env)')
    .option('--url <url>',                   'API base URL (overrides config/env)')
    .option('--json',                        'Output raw JSON')
    .action(async (opts: {
      provider: string;
      name: string;
      credentials: string;
      scopes?: string;
      token?: string;
      url?: string;
      json?: boolean;
    }) => {
      // Validate inputs before making any network calls
      if (!opts.name.trim()) bail('--name cannot be empty');
      try {
        JSON.parse(opts.credentials);
      } catch {
        bail('--credentials must be valid JSON (e.g. \'{"apiKey":"...","region":"us-east-1"}\')');
      }

      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Creating provider account…');
      try {
        const p = await client.providers.create({
          provider:    opts.provider as CloudProvider,
          displayName: opts.name.trim(),
          credentials: opts.credentials,
          scopes:      opts.scopes?.split(',').map(x => x.trim()),
        });

        if (opts.json) jsonOut(p);

        s?.succeed(c.success(`Provider "${p.displayName}" created`));
        console.log();
        console.log('  ' + c.dim('ID:       ') + c.id(p.id));
        console.log('  ' + c.dim('Provider: ') + c.bold(p.provider));
        console.log('  ' + c.dim('Status:   ') + statusColor(p.status));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── providers delete ──────────────────────────────────────────────────────────

  cmd
    .command('delete <id>')
    .description('Deactivate and remove a provider account')
    .option('--yes',           'Skip confirmation prompt')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .action(async (id: string, opts: { yes?: boolean; token?: string; url?: string }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      if (!opts.yes) {
        const ok = await confirm({ message: `Delete provider ${c.bold(id)}?`, default: false });
        if (!ok) { console.log(c.dim('Aborted.')); return; }
      }

      const s = spin(`Deleting ${c.bold(id)}…`);
      try {
        await client.providers.delete(id);
        s.succeed(c.success('Provider deleted'));
        console.log();
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── providers health ──────────────────────────────────────────────────────────

  cmd
    .command('health')
    .description('Check provider credential health (all providers or a specific one)')
    .option('--provider <id>', 'Check a single provider by ID')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (opts: { provider?: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Checking provider health…');

      try {
        if (opts.provider) {
          const result = await client.providers.checkHealth(opts.provider);

          if (opts.json) jsonOut(result);

          const ok = result.healthy ?? (result.status === 'active' || result.status === 'healthy');
          ok ? s?.succeed(c.success(`Status: ${result.status}`))
             : s?.fail(c.error(`Status: ${result.status}`));

          if (result.message) {
            console.log(c.dim('  ' + result.message));
          }
          console.log();
        } else {
          const providers = await client.providers.getBulkHealth();

          if (opts.json) jsonOut(providers);

          s?.succeed(c.success(`${providers.length} provider(s) — stored status; pass --provider <id> to run a live check`));
          console.log();

          printTable(
            ['PROVIDER ID', 'PROVIDER', 'STATUS', 'LAST VERIFIED', 'WARNING'],
            providers.map(p => [
              c.id(p.providerId.slice(0, 8)),
              c.bold(p.provider),
              statusColor(p.status),
              fmtDate(p.checkedAt),
              p.healthWarning ? c.warn(p.healthWarning) : c.dim('—'),
            ]),
          );
          console.log();
        }
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
