import type { Command } from 'commander';
import type { AW3Config } from '../lib/config.js';
import { buildClient } from '../lib/client.js';
import { getDeploymentIds, type DeploymentStrategy } from '@aw3/sdk';
import { spin, c, statusColor, bail, jsonOut } from '../lib/ui.js';
import { waitForDeployments, printDeployment, isFailedStatus } from '../lib/deployments.js';

const STRATEGIES = ['standard', 'blue-green', 'canary'];

export function registerDeploy(program: Command): void {
  program
    .command('deploy')
    .description('Trigger a deployment for a service')
    .requiredOption('--service <serviceId>', 'Service ID to deploy')
    .option('--commit <sha>',    'Git commit SHA')
    .option('--message <msg>',   'Commit message')
    .option('--branch <branch>', 'Branch to build when no --commit is given (default: the project default branch)')
    .option('--target <id>',     'Deploy to only this provider target (default: every active target)')
    .option('--strategy <s>',    'Deployment strategy: standard | blue-green | canary', 'standard')
    .option('--intent <text>',   'Natural language deployment intent (uses AI resolver)')
    .option('--token <token>',   'API token (overrides config/env)')
    .option('--url <url>',       'API base URL (overrides config/env)')
    .option('--json',            'Output raw JSON')
    .action(async (opts: {
      service: string;
      commit?: string;
      message?: string;
      branch?: string;
      target?: string;
      strategy?: string;
      intent?: string;
      token?: string;
      url?: string;
      json?: boolean;
    }) => {
      if (opts.strategy && !STRATEGIES.includes(opts.strategy)) {
        bail(`--strategy must be one of: ${STRATEGIES.join(', ')}`);
      }

      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      let client: ReturnType<typeof buildClient>;
      try {
        client = buildClient(overrides);
      } catch (err) {
        bail((err as Error).message);
      }

      const s = opts.json ? null : spin(
        opts.intent
          ? `Resolving intent: "${opts.intent}"`
          : `Triggering deployment for ${c.bold(opts.service)}`
      );

      let result: unknown;

      try {
        if (opts.intent) {
          // `deploy --intent` is an explicit deploy, so execute the plan (confirm=true).
          // `aw3 intent` previews the plan first.
          result = await client.deployments.deployWithIntent(opts.service, opts.intent, { confirm: true });
        } else {
          result = await client.deployments.deploy(opts.service, {
            commitSha:     opts.commit,
            commitMessage: opts.message,
            branch:        opts.branch,
            targetId:      opts.target,
            strategy:      opts.strategy as DeploymentStrategy,
          });
        }
      } catch (err) {
        s?.fail(c.error('Deploy request failed'));
        bail((err as Error).message);
      }

      // One deploy fans out to every active provider target: one Deployment per target.
      const ids = getDeploymentIds(result);
      if (ids.length === 0) {
        s?.fail(c.error('No deployment was started'));
        const failures = (result as { failedTargets?: Array<{ targetId: string; error: string }> }).failedTargets ?? [];
        for (const f of failures) console.log(c.dim(`  ${f.targetId.slice(0, 8)}: `) + c.error(f.error));
        if (opts.json) jsonOut(result);
        process.exit(1);
      }
      if (s) s.text = `Deployment ${ids.map((id) => c.id(id.slice(0, 8))).join(', ')} started — waiting…`;

      const deployments = await waitForDeployments(client, ids, s);

      if (opts.json) {
        jsonOut(deployments.length === 1 ? deployments[0] : deployments);
      }

      const ok = deployments.every((d) => !isFailedStatus(d.status));
      const summary = deployments.map((d) => statusColor(d.status)).join(', ');
      if (ok) {
        s?.succeed(c.success(`Deployment ${summary}`));
      } else {
        s?.fail(c.error(`Deployment ${summary}`));
      }

      for (const d of deployments) {
        console.log();
        printDeployment(d);
      }
      console.log();

      if (!ok) process.exit(1);
    });
}
