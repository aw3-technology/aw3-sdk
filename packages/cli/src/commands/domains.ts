import { Command } from 'commander';
import { confirm } from '@inquirer/prompts';
import { buildClient } from '../lib/client.js';
import { spin, c, printTable, sslColor, fmtDate, bail, jsonOut } from '../lib/ui.js';

export function registerDomains(program: Command): void {
  const cmd = program.command('domains').description('Manage custom domains');

  // ── domains list ──────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List all custom domains')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching domains…');
      try {
        const domains = await client.services.listDomains();

        if (opts.json) jsonOut(domains);

        s?.succeed(c.success(`${domains.length} domain(s)`));
        console.log();

        printTable(
          ['ID', 'HOSTNAME', 'SSL', 'VERIFIED', 'EXPIRES'],
          domains.map(d => [
            c.id(d.id.slice(0, 8)),
            c.bold(d.hostname),
            sslColor(d.sslStatus),
            d.verifiedAt ? c.success('yes') : c.warn('no'),
            d.certExpiresAt ? fmtDate(d.certExpiresAt) : c.dim('—'),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── domains get ───────────────────────────────────────────────────────────────

  cmd
    .command('get <id>')
    .description('Get details for a domain')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching domain…');
      try {
        const domain = await client.services.getDomain(id);

        if (opts.json) jsonOut(domain);

        s?.succeed(c.success(domain.hostname));
        console.log();
        console.log('  ' + c.dim('ID:          ') + c.id(domain.id));
        console.log('  ' + c.dim('Hostname:    ') + c.bold(domain.hostname));
        console.log('  ' + c.dim('SSL Status:  ') + sslColor(domain.sslStatus));
        console.log('  ' + c.dim('Verified:    ') + (domain.verifiedAt ? c.success('yes') : c.warn('no')));
        if (domain.routingMode) {
          console.log('  ' + c.dim('Routing:     ') + domain.routingMode);
        }
        if (domain.tlsMinVersion) {
          console.log('  ' + c.dim('TLS min:     ') + domain.tlsMinVersion);
        }
        if (domain.certExpiresAt) {
          console.log('  ' + c.dim('Expires:     ') + fmtDate(domain.certExpiresAt));
        }
        console.log('  ' + c.dim('Created:     ') + fmtDate(domain.createdAt));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── domains create ────────────────────────────────────────────────────────────

  cmd
    .command('create')
    .description('Add a custom domain to a service')
    .requiredOption('--hostname <hostname>', 'Fully qualified domain name')
    .requiredOption('--service <id>',        'Service ID to attach to')
    .option('--token <token>',               'API token (overrides config/env)')
    .option('--url <url>',                   'API base URL (overrides config/env)')
    .option('--json',                        'Output raw JSON')
    .action(async (opts: { hostname: string; service: string; token?: string; url?: string; json?: boolean }) => {
      if (!opts.hostname.trim()) bail('--hostname cannot be empty');
      if (!opts.service.trim()) bail('--service cannot be empty');

      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin(`Adding domain ${c.bold(opts.hostname.trim())}…`);
      try {
        const domain = await client.services.createDomain({
          hostname:  opts.hostname.trim(),
          serviceId: opts.service.trim(),
        });

        if (opts.json) jsonOut(domain);

        s?.succeed(c.success(`Domain "${domain.hostname}" added`));
        console.log();
        console.log('  ' + c.dim('ID:       ') + c.id(domain.id));
        console.log('  ' + c.dim('SSL:      ') + sslColor(domain.sslStatus));
        console.log('  ' + c.dim('Verified: ') + (domain.verifiedAt ? c.success('yes') : c.warn('pending')));
        if (domain.dnsVerificationRecord) {
          console.log('  ' + c.dim('DNS TXT:  ') + domain.dnsVerificationRecord);
        }
        console.log();
        if (!domain.verifiedAt) {
          console.log(c.dim(`  Run \`aw3 domains verify ${domain.id}\` to check DNS verification status.`));
          console.log();
        }
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── domains delete ────────────────────────────────────────────────────────────

  cmd
    .command('delete <id>')
    .description('Remove a custom domain')
    .option('--yes',           'Skip confirmation')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .action(async (id: string, opts: { yes?: boolean; token?: string; url?: string }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      if (!opts.yes) {
        const ok = await confirm({ message: `Delete domain ${c.bold(id)}?`, default: false });
        if (!ok) { console.log(c.dim('Aborted.')); return; }
      }

      const s = spin('Deleting domain…');
      try {
        await client.services.deleteDomain(id);
        s.succeed(c.success('Domain deleted'));
        console.log();
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── domains verify ────────────────────────────────────────────────────────────

  cmd
    .command('verify <id>')
    .description('Check DNS verification status for a domain')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Checking DNS verification…');
      try {
        const result = await client.services.checkDnsVerification(id);

        if (opts.json) jsonOut(result);

        if (result.verified) {
          s?.succeed(c.success('Domain verified'));
        } else {
          s?.warn(c.warn('Not yet verified'));
          console.log();
          if (result.txtRecord) {
            console.log('  Add this TXT record to your DNS:');
            console.log('  ' + c.bold(result.txtRecord));
          } else {
            console.log(c.dim(`  No TXT record yet — run \`aw3 domains ssl ${id}\` to start verification.`));
          }
          for (const step of result.steps ?? []) {
            console.log(c.dim(`  ${step.step}. ${step.title}: `) + step.status);
          }
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── domains ssl ───────────────────────────────────────────────────────────────

  cmd
    .command('ssl <id>')
    .description('Provision SSL certificate for a domain')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (id: string, opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Provisioning SSL certificate…');
      try {
        const result = await client.services.provisionSsl(id);

        if (opts.json) jsonOut(result);

        s?.succeed(c.success(`SSL status: ${sslColor(result.status)}`));
        if (result.dnsVerificationRecord) {
          console.log('  Add this TXT record to your DNS, then run ' + c.bold(`aw3 domains verify ${id}`) + ':');
          console.log('  ' + c.bold(result.dnsVerificationRecord));
        }
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── domains expiring ──────────────────────────────────────────────────────────

  cmd
    .command('expiring')
    .description('List domains with expiring SSL certificates')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON')
    .action(async (opts: { token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Checking for expiring domains…');
      try {
        const domains = await client.services.getExpiringDomains();

        if (opts.json) jsonOut(domains);

        if (domains.length === 0) {
          s?.succeed(c.success('No expiring domains'));
          console.log();
          return;
        }

        s?.warn(c.warn(`${domains.length} domain(s) expiring soon`));
        console.log();

        printTable(
          ['ID', 'HOSTNAME', 'SSL', 'EXPIRES'],
          domains.map(d => [
            c.id(d.id.slice(0, 8)),
            c.bold(d.hostname),
            sslColor(d.sslStatus),
            d.certExpiresAt ? fmtDate(d.certExpiresAt) : c.dim('—'),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
