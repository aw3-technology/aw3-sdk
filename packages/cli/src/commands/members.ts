import { Command } from 'commander';
import { confirm } from '@inquirer/prompts';
import { rawRequest } from '../lib/client.js';
import { spin, c, printTable, fmtDate, bail, jsonOut } from '../lib/ui.js';
import type { AW3Config } from '../lib/config.js';

const VALID_ROLES = ['owner', 'admin', 'member', 'viewer'] as const;
// POST /invitations accepts these; promote to owner afterwards with `members role`.
const INVITE_ROLES = ['admin', 'member', 'viewer'] as const;

export function registerMembers(program: Command): void {
  const cmd = program.command('members').description('Manage org team members');

  // ── members list ──────────────────────────────────────────────────────────────

  cmd
    .command('list')
    .description('List team members in the org')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (opts: { token?: string; url?: string; json?: boolean }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin('Fetching members…');
      try {
        const result = await rawRequest<{ data: any[] }>('GET', '/members', overrides);
        if (opts.json) jsonOut(result);
        s?.succeed(c.success(`Members (${(result.data ?? []).length})`));
        console.log();
        printTable(
          ['USER ID', 'NAME', 'EMAIL', 'ROLE', 'JOINED'],
          (result.data ?? []).map((m: any) => [
            c.id((m.userId ?? m.id ?? '').slice(0, 8)),
            c.bold(m.name ?? c.dim('—')),
            m.email ?? c.dim('—'),
            m.role ?? '',
            fmtDate(m.joinedAt),
          ]),
        );
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── members invite ────────────────────────────────────────────────────────────

  cmd
    .command('invite')
    .description('Invite a user to the org by email')
    .requiredOption('--email <email>', 'Email address to invite')
    .option('--role <role>',          `Role: ${INVITE_ROLES.join(' | ')}`, 'member')
    .option('--token <token>',        'API token (overrides config/env)')
    .option('--url <url>',            'API base URL (overrides config/env)')
    .option('--json',                 'Output raw JSON')
    .action(async (opts: { email: string; role: string; token?: string; url?: string; json?: boolean }) => {
      if (!INVITE_ROLES.includes(opts.role as any)) {
        bail(`--role must be one of: ${INVITE_ROLES.join(', ')} (invite first, then \`aw3 members role <userId> --role owner\`)`);
      }

      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin(`Inviting ${opts.email}…`);
      try {
        // There is no /members/invite route; invitations live at POST /invitations → { data }.
        const result = await rawRequest<any>('POST', '/invitations', overrides, {
          email: opts.email,
          role:  opts.role,
        });
        if (opts.json) jsonOut(result);
        const invitation = result?.data ?? result;
        s?.succeed(c.success(`Invitation sent to ${opts.email}`));
        console.log();
        if (invitation?.id) console.log('  ' + c.dim('Invitation ID: ') + c.id(invitation.id));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── members role ──────────────────────────────────────────────────────────────

  cmd
    .command('role <userId>')
    .description('Change a member\'s role')
    .requiredOption('--role <role>', `New role: ${VALID_ROLES.join(' | ')}`)
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .option('--json',         'Output raw JSON')
    .action(async (userId: string, opts: { role: string; token?: string; url?: string; json?: boolean }) => {
      if (!VALID_ROLES.includes(opts.role as any)) {
        bail(`--role must be one of: ${VALID_ROLES.join(', ')}`);
      }

      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      const s = opts.json ? null : spin(`Updating role for ${c.id(userId.slice(0, 8))}…`);
      try {
        const result = await rawRequest<any>('PATCH', `/members/${userId}/role`, overrides, {
          role: opts.role,
        });
        if (opts.json) jsonOut(result);
        s?.succeed(c.success(`Role updated to ${c.bold(opts.role)}`));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── members remove ────────────────────────────────────────────────────────────

  cmd
    .command('remove <userId>')
    .description('Remove a member from the org')
    .option('-y, --yes',      'Skip confirmation')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',    'API base URL (overrides config/env)')
    .action(async (userId: string, opts: { yes?: boolean; token?: string; url?: string }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      if (!opts.yes) {
        const ok = await confirm({ message: `Remove member ${c.bold(userId)} from the org?`, default: false });
        if (!ok) { console.log(c.dim('Aborted.')); return; }
      }

      const s = spin(`Removing member ${c.id(userId.slice(0, 8))}…`);
      try {
        await rawRequest<void>('DELETE', `/members/${userId}`, overrides);
        s.succeed(c.success('Member removed'));
      } catch (err) {
        s.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
