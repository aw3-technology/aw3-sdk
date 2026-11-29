import { Command } from 'commander';
import { getDeploymentIds, type AW3Client, type TrafficStatus } from '@aw3/sdk';
import { buildClient } from '../lib/client.js';
import { spin, c, printTable, bail, jsonOut } from '../lib/ui.js';

function printTrafficStatus(ts: TrafficStatus): void {
  console.log();
  console.log('  ' + c.dim('Service:  ') + c.bold(ts.serviceId));
  console.log();

  printTable(
    ['TARGET', 'PROVIDER ACCOUNT', 'REGION', 'WEIGHT', 'ACTIVE'],
    ts.weights.map(w => [
      c.id(w.targetId),
      c.dim((w.providerAccountId ?? w.provider ?? '—').slice(0, 8)),
      w.region ?? c.dim('—'),
      `${w.weight}%`,
      w.isActive === false ? c.dim('no') : c.success('yes'),
    ]),
  );
  console.log();
}

/** Mutating traffic routes don't return the full picture — re-read it for display. */
async function printCurrent(client: AW3Client, serviceId: string): Promise<void> {
  try { printTrafficStatus(await client.traffic.getStatus(serviceId)); }
  catch { /* display only */ }
}

function printStartedDeployments(result: unknown): void {
  const ids = getDeploymentIds(result);
  if (ids.length === 0) console.log('  ' + c.warn('No deployment was started — check the target and its provider account.'));
  for (const id of ids) console.log('  ' + c.dim('Deployment ID: ') + c.id(id));
}

export function registerTraffic(program: Command): void {
  const cmd = program.command('traffic').description('Manage traffic routing');

  // ── traffic status ────────────────────────────────────────────────────────────

  cmd
    .command('status')
    .description('Show current traffic weights for a service')
    .requiredOption('--service <id>', 'Service ID')
    .option('--token <token>',  'API token (overrides config/env)')
    .option('--url <url>',      'API base URL (overrides config/env)')
    .option('--json',           'Output raw JSON')
    .action(async (opts: { service: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Fetching traffic status…');
      try {
        const ts = await client.traffic.getStatus(opts.service);
        if (opts.json) jsonOut(ts);
        s?.succeed(c.success('Traffic status'));
        printTrafficStatus(ts);
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── traffic weights ───────────────────────────────────────────────────────────

  cmd
    .command('weights')
    .description('Set traffic weights across targets — e.g. targetA=70 targetB=30')
    .requiredOption('--service <id>', 'Service ID')
    .argument('<assignments...>', 'targetId=percentage pairs (must sum to 100)')
    .option('--token <token>',  'API token (overrides config/env)')
    .option('--url <url>',      'API base URL (overrides config/env)')
    .option('--json',           'Output raw JSON')
    .action(async (assignments: string[], opts: { service: string; token?: string; url?: string; json?: boolean }) => {
      if (assignments.length === 0) bail('At least one targetId=percentage assignment is required');

      const weights: Record<string, number> = {};
      for (const a of assignments) {
        const eq = a.indexOf('=');
        if (eq === -1) bail(`Invalid assignment "${a}" — expected targetId=percentage`);
        const targetId = a.slice(0, eq).trim();
        if (!targetId) bail(`Empty target ID in assignment "${a}"`);
        const pct = parseInt(a.slice(eq + 1), 10);
        if (isNaN(pct) || pct < 0 || pct > 100) {
          bail(`Weight for "${targetId}" must be 0–100 (got "${a.slice(eq + 1)}")`);
        }
        weights[targetId] = pct;
      }

      const total = Object.values(weights).reduce((a, b) => a + b, 0);
      if (total !== 100) bail(`Weights must sum to 100 (got ${total})`);

      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Updating weights…');
      try {
        const res = await client.traffic.setWeights(opts.service, weights);
        if (opts.json) jsonOut(res);
        s?.succeed(c.success('Weights updated'));
        await printCurrent(client, opts.service);
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── traffic blue-green ────────────────────────────────────────────────────────

  cmd
    .command('blue-green')
    .description('Start a blue/green deployment (green target gets 0% initially)')
    .requiredOption('--service <id>',  'Service ID')
    .requiredOption('--green <id>',    'Green target ID to deploy')
    .option('--commit <sha>',          'Commit SHA')
    .option('--message <msg>',         'Commit message')
    .option('--token <token>',         'API token (overrides config/env)')
    .option('--url <url>',             'API base URL (overrides config/env)')
    .option('--json',                  'Output raw JSON')
    .action(async (opts: {
      service: string;
      green: string;
      commit?: string;
      message?: string;
      token?: string;
      url?: string;
      json?: boolean;
    }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Starting blue/green deployment…');
      try {
        const result = await client.traffic.startBlueGreen({
          serviceId:      opts.service,
          greenTargetId:  opts.green,
          commitSha:      opts.commit,
          commitMessage:  opts.message,
        });
        if (opts.json) jsonOut(result);
        s?.succeed(c.success('Blue/green deployment started'));
        console.log();
        printStartedDeployments(result.deployment);
        console.log(c.dim(`\n  Use \`aw3 traffic promote --service ${opts.service} --green ${opts.green}\` to shift traffic to green.\n`));
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── traffic promote ───────────────────────────────────────────────────────────

  cmd
    .command('promote')
    .description('Promote green target to 100% traffic (blue/green)')
    .requiredOption('--service <id>', 'Service ID')
    .requiredOption('--green <id>',   'Green target ID to promote')
    .option('--token <token>',  'API token (overrides config/env)')
    .option('--url <url>',      'API base URL (overrides config/env)')
    .option('--json',           'Output raw JSON')
    .action(async (opts: { service: string; green: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Promoting green to 100%…');
      try {
        const res = await client.traffic.promoteBlueGreen(opts.service, opts.green);
        if (opts.json) jsonOut(res);
        s?.succeed(c.success('Green target promoted'));
        await printCurrent(client, opts.service);
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── traffic canary ────────────────────────────────────────────────────────────

  cmd
    .command('canary')
    .description('Start a canary deployment at an initial traffic percentage')
    .requiredOption('--service <id>',  'Service ID')
    .requiredOption('--canary <id>',   'Canary target ID')
    .requiredOption('--stable <id>',   'Stable target ID')
    .option('--weight <pct>',          'Initial canary traffic % (1–50)', '5')
    .option('--commit <sha>',          'Commit SHA')
    .option('--message <msg>',         'Commit message')
    .option('--token <token>',         'API token (overrides config/env)')
    .option('--url <url>',             'API base URL (overrides config/env)')
    .option('--json',                  'Output raw JSON')
    .action(async (opts: {
      service: string;
      canary: string;
      stable: string;
      weight: string;
      commit?: string;
      message?: string;
      token?: string;
      url?: string;
      json?: boolean;
    }) => {
      const initialWeight = parseInt(opts.weight, 10);
      if (isNaN(initialWeight) || initialWeight < 1 || initialWeight > 50) {
        bail(`--weight must be 1–50 (got "${opts.weight}")`);
      }

      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Starting canary deployment…');
      try {
        const result = await client.traffic.startCanary({
          serviceId:      opts.service,
          canaryTargetId: opts.canary,
          stableTargetId: opts.stable,
          initialWeight,
          commitSha:      opts.commit,
          commitMessage:  opts.message,
        });
        if (opts.json) jsonOut(result);
        s?.succeed(c.success(`Canary at ${result.currentWeight ?? initialWeight}% traffic`));
        console.log();
        printStartedDeployments(result.deployment);
        console.log(c.dim(`\n  Use \`aw3 traffic canary-advance --service ${opts.service} --canary ${opts.canary} --stable ${opts.stable}\` to ramp up.\n`));
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── traffic canary-advance ────────────────────────────────────────────────────

  cmd
    .command('canary-advance')
    .description('Advance canary to next ramp step (1 → 5 → 10 → 25 → 50 → 100%)')
    .requiredOption('--service <id>', 'Service ID')
    .requiredOption('--canary <id>',  'Canary target ID')
    .requiredOption('--stable <id>',  'Stable target ID')
    .option('--token <token>',  'API token (overrides config/env)')
    .option('--url <url>',      'API base URL (overrides config/env)')
    .option('--json',           'Output raw JSON')
    .action(async (opts: { service: string; canary: string; stable: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Advancing canary…');
      try {
        const res = await client.traffic.advanceCanary(opts.service, { canaryTargetId: opts.canary, stableTargetId: opts.stable });
        if (opts.json) jsonOut(res);
        s?.succeed(c.success(`Canary advanced ${res.previousWeight ?? '?'}% → ${res.currentWeight ?? '?'}%${res.fullyRamped ? ' (fully ramped)' : ''}`));
        await printCurrent(client, opts.service);
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── traffic canary-rollback ───────────────────────────────────────────────────

  cmd
    .command('canary-rollback')
    .description('Roll back canary (canary → 0%, stable → 100%)')
    .requiredOption('--service <id>', 'Service ID')
    .requiredOption('--canary <id>',  'Canary target ID')
    .requiredOption('--stable <id>',  'Stable target ID')
    .option('--token <token>',  'API token (overrides config/env)')
    .option('--url <url>',      'API base URL (overrides config/env)')
    .option('--json',           'Output raw JSON')
    .action(async (opts: { service: string; canary: string; stable: string; token?: string; url?: string; json?: boolean }) => {
      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Rolling back canary…');
      try {
        const res = await client.traffic.rollbackCanary(opts.service, { canaryTargetId: opts.canary, stableTargetId: opts.stable });
        if (opts.json) jsonOut(res);
        s?.succeed(c.success('Canary rolled back — stable at 100%'));
        await printCurrent(client, opts.service);
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });

  // ── traffic geo ───────────────────────────────────────────────────────────────

  cmd
    .command('geo')
    .description('Set geo-routing rules for a service (JSON array)')
    .requiredOption('--service <id>',  'Service ID')
    .requiredOption('--rules <json>',  'JSON array: [{ "region": "us", "targetId": "...", "geoPrefix": "US" }]')
    .option('--token <token>',         'API token (overrides config/env)')
    .option('--url <url>',             'API base URL (overrides config/env)')
    .option('--json',                  'Output raw JSON')
    .action(async (opts: { service: string; rules: string; token?: string; url?: string; json?: boolean }) => {
      // Parse JSON
      let parsedRules: unknown;
      try {
        parsedRules = JSON.parse(opts.rules);
      } catch (e) {
        bail(`--rules is not valid JSON: ${(e as SyntaxError).message}`);
      }

      // Validate structure
      if (!Array.isArray(parsedRules)) bail('--rules must be a JSON array');
      for (let i = 0; i < parsedRules.length; i++) {
        const r = parsedRules[i] as Record<string, unknown>;
        if (!r || typeof r !== 'object') bail(`Rule [${i}] must be an object`);
        if (typeof r['region'] !== 'string' || !r['region'])     bail(`Rule [${i}] missing "region" string`);
        if (typeof r['targetId'] !== 'string' || !r['targetId']) bail(`Rule [${i}] missing "targetId" string`);
        if (typeof r['geoPrefix'] !== 'string' || !r['geoPrefix']) bail(`Rule [${i}] missing "geoPrefix" string`);
      }
      const rules = parsedRules as Array<{ region: string; targetId: string; geoPrefix: string }>;

      let client: ReturnType<typeof buildClient>;
      try { client = buildClient({ token: opts.token, baseUrl: opts.url }); }
      catch (err) { bail((err as Error).message); }

      const s = opts.json ? null : spin('Setting geo-routing rules…');
      try {
        const result = await client.traffic.setGeoRouting(opts.service, rules);
        if (opts.json) jsonOut(result);
        s?.succeed(c.success(`Geo-routing updated (${rules.length} rule(s))`));
        console.log();
      } catch (err) {
        s?.fail(c.error('Failed'));
        bail((err as Error).message);
      }
    });
}
