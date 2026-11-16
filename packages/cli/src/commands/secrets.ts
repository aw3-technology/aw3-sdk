import { Command } from 'commander';
import { AW3Error } from '@aw3/sdk';
import { buildClient } from '../lib/client.js';
import { spin, c, printTable, fmtDateShort, bail, jsonOut } from '../lib/ui.js';

export function registerSecrets(program: Command): void {
  const secrets = program.command('secrets').description('Manage environment secrets');

  // ── secrets list ─────────────────────────────────────────────────────────────

  secrets
    .command('list')
    .description('List secret keys for an environment (values are never shown)')
    .requiredOption('--env <envId>', 'Environment ID')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (opts: { env: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try {
        client = buildClient({ token: opts.token, baseUrl: opts.url });
      } catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching secrets…');

      try {
        const res   = await client.secrets.list(opts.env);
        const items = Array.isArray(res) ? res : res.data ?? [];

        if (opts.json) jsonOut(items);

        s?.succeed(c.success(`${items.length} secret(s)`));
        console.log();

        if (items.length === 0) {
          console.log(c.dim('  No secrets in this environment.'));
        } else {
          printTable(
            ['KEY', 'UPDATED', 'LAST ROTATED'],
            items.map(secret => [
              c.bold(secret.key),
              fmtDateShort(secret.updatedAt),
              fmtDateShort(secret.lastRotatedAt),
            ]),
          );
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── secrets set ──────────────────────────────────────────────────────────────

  secrets
    .command('set <assignments...>')
    .description('Set one or more secrets — format: KEY=value')
    .requiredOption('--env <envId>', 'Environment ID')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON (array of results)')
    .action(async (assignments: string[], opts: { env: string; token?: string; url?: string; json?: boolean }) => {
      const pairs = assignments.map((a) => {
        const eq = a.indexOf('=');
        if (eq === -1) bail(`Invalid assignment "${a}" — expected KEY=value`);
        return { key: a.slice(0, eq), value: a.slice(eq + 1) };
      });

      let client: ReturnType<typeof buildClient>;
      try {
        client = buildClient({ token: opts.token, baseUrl: opts.url });
      } catch (err) { bail((err as Error).message); }

      const results: { key: string; status: string }[] = [];

      for (const pair of pairs) {
        const s = opts.json ? null : spin(`Setting ${c.bold(pair.key)}…`);
        try {
          // Try create first; if conflict, delete+recreate
          try {
            await client.secrets.create(opts.env, { key: pair.key, value: pair.value });
            s?.succeed(c.success(`✓ Created  ${pair.key}`));
            results.push({ key: pair.key, status: 'created' });
          } catch (createErr: unknown) {
            const errStatusCode = (createErr as { statusCode?: number })?.statusCode;
            const isConflict =
              (createErr instanceof AW3Error && createErr.code === 'CONFLICT') ||
              errStatusCode === 409;

            if (isConflict) {
              const listRes  = await client.secrets.list(opts.env);
              const existing = (Array.isArray(listRes) ? listRes : listRes.data ?? [])
                .find(sec => sec.key === pair.key);

              if (existing) {
                await client.secrets.delete(existing.id);
                await client.secrets.create(opts.env, { key: pair.key, value: pair.value });
                s?.succeed(c.success(`✓ Updated  ${pair.key}`));
                results.push({ key: pair.key, status: 'updated' });
              } else {
                throw createErr;
              }
            } else {
              throw createErr;
            }
          }
        } catch (err: unknown) {
          s?.fail(c.error(`✗ Failed   ${pair.key}`));
          console.error(c.dim(`         ${(err as Error).message}`));
          results.push({ key: pair.key, status: 'error' });
        }
      }

      if (opts.json) jsonOut(results);

      const ok = results.filter(r => r.status !== 'error').length;
      console.log();
      console.log(c.dim(`${ok}/${pairs.length} secret(s) saved.`));
      console.log();
    });

  // ── secrets delete ────────────────────────────────────────────────────────────

  secrets
    .command('delete <key>')
    .description('Delete a secret by key name')
    .requiredOption('--env <envId>', 'Environment ID')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (key: string, opts: { env: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try {
        client = buildClient({ token: opts.token, baseUrl: opts.url });
      } catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin(`Deleting ${c.bold(key)}…`);

      try {
        const listRes  = await client.secrets.list(opts.env);
        const existing = (Array.isArray(listRes) ? listRes : listRes.data ?? [])
          .find(sec => sec.key === key);

        if (!existing) {
          s?.fail(c.error(`Secret "${key}" not found`));
          process.exit(1);
        }

        await client.secrets.delete(existing.id);

        if (opts.json) jsonOut({ deleted: true, key });

        s?.succeed(c.success(`Deleted secret: ${key}`));
        console.log();
      } catch (err) {
        s?.fail(c.error('Delete failed'));
        bail((err as Error).message);
      }
    });
}
