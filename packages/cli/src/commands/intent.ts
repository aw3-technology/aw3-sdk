import type { Command } from 'commander';
import { confirm } from '@inquirer/prompts';
import { getDeploymentIds } from '@aw3/sdk';
import type { AW3Config } from '../lib/config.js';
import { buildClient } from '../lib/client.js';
import { spin, c, statusColor, bail, jsonOut } from '../lib/ui.js';
import { waitForDeployments, printDeployment, isFailedStatus } from '../lib/deployments.js';

export function registerIntent(program: Command): void {
  program
    .command('intent')
    .description('Deploy using a natural language intent (AI-powered)')
    .requiredOption('--service <id>', 'Service ID to deploy')
    .argument('<intent>', 'Deployment instruction, e.g. "deploy to cheapest US region"')
    .option('--dry-run',       'Show the AI plan without deploying')
    .option('--yes',           'Execute the plan without a confirmation prompt')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>',     'API base URL (overrides config/env)')
    .option('--json',          'Output raw JSON (prints the plan unless --yes is given)')
    .action(async (intent: string, opts: {
      service: string;
      dryRun?: boolean;
      yes?: boolean;
      token?: string;
      url?: string;
      json?: boolean;
    }) => {
      const overrides: Partial<AW3Config> = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url)   overrides.baseUrl = opts.url;

      let client: ReturnType<typeof buildClient>;
      try {
        client = buildClient(overrides);
      } catch (err) {
        bail((err as Error).message);
      }

      if (!opts.json) {
        console.log();
        console.log(c.bold('Intent Deploy'));
        console.log(c.dim('  Service: ') + opts.service);
        console.log(c.dim('  Intent:  ') + c.info(`"${intent}"`));
        console.log();
      }

      const s = opts.json || opts.yes ? null : spin('Resolving intent with AI…');

      try {
        // The API plans first (confirm=false) and only deploys on confirm=true.
        if (!opts.yes) {
          const plan = await client.deployments.deployWithIntent(opts.service, intent, { confirm: false });
          if (opts.json) jsonOut(plan);
          s?.succeed(c.success(`Plan: ${c.bold(plan.action)}`));
          if (plan.reasoning) console.log('  ' + c.dim('Reasoning: ') + plan.reasoning);
          if (plan.preview?.wouldDeploy?.length) {
            console.log('  ' + c.dim('Targets:   ') + plan.preview.wouldDeploy.map((t) => t.slice(0, 8)).join(', '));
          }
          if (plan.preview?.wouldRollbackTo) {
            console.log('  ' + c.dim('Roll back to: ') + c.id(plan.preview.wouldRollbackTo));
          }
          console.log();
          if (opts.dryRun) return;
          const ok = await confirm({ message: 'Execute this plan?', default: false });
          if (!ok) { console.log(c.dim('Aborted.')); return; }
        }

        const s2 = opts.json ? null : spin('Executing plan…');
        const result = await client.deployments.deployWithIntent(opts.service, intent, { confirm: true });
        const ids = getDeploymentIds(result.result);
        if (ids.length === 0) {
          if (opts.json) jsonOut(result);
          s2?.fail(c.error(`No deployment was started (action: ${result.action})`));
          process.exit(1);
        }
        if (s2) s2.text = `Deployment ${ids.map((id) => c.id(id.slice(0, 8))).join(', ')} started — waiting…`;

        const deployments = await waitForDeployments(client, ids, s2);
        if (opts.json) jsonOut(deployments.length === 1 ? deployments[0] : deployments);

        const ok = deployments.every((d) => !isFailedStatus(d.status));
        const summary = deployments.map((d) => statusColor(d.status)).join(', ');
        if (ok) s2?.succeed(c.success(`Deployment ${summary}`));
        else    s2?.fail(c.error(`Deployment ${summary}`));

        for (const d of deployments) { console.log(); printDeployment(d); }
        console.log();
        if (!ok) process.exit(1);
      } catch (err) {
        s?.fail(c.error('Intent deploy failed'));
        bail((err as Error).message);
      }
    });
}
