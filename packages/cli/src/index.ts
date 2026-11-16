#!/usr/bin/env node
/**
 * AW3 CLI — Multi-cloud deployment control plane
 *
 * Usage:
 *   aw3 <command> [options]
 *   aw3 "deploy main to prod with canary"  # Natural language mode
 *
 * Commands:
 *   deploy      Deploy a service to the cloud
 *   logs        Stream or fetch deployment logs
 *   rollback    Roll back to a previous deployment
 *   status      Show deployment and service status
 *   intent      Natural language deployment intent
 *   login       Authenticate with AW3
 *   secrets     Manage service secrets
 *   pipelines   Manage deployment pipelines
 *   builds      Manage CI builds
 *   alerts      Manage alert rules and view firings
 *   incidents   View and manage incidents
 *   budgets     Manage cloud spend budgets
 *   members     Manage org team members
 *   tokens      Manage API tokens
 *   audit       View the immutable audit log
 *   drift       Infrastructure drift detection
 *   preview     Manage preview environments
 *   dev         Start local cloud emulator
 *   debug       Interactive troubleshooting TUI
 *   completion  Generate shell completion scripts
 *
 * Natural language mode:
 *   If the first argument doesn't match a known command, it's treated
 *   as a natural language intent and sent to the AI intent API.
 *   Examples:
 *     aw3 "deploy main to production with canary at 10%"
 *     aw3 "roll back the api-service to yesterday's build"
 *     aw3 "show me the health of all services"
 */

import { Command } from 'commander';
import { registerDeploy }  from './commands/deploy.js';
import { registerLogs }    from './commands/logs.js';
import { registerRollback } from './commands/rollback.js';
import { registerStatus }  from './commands/status.js';
import { registerIntent }  from './commands/intent.js';
import { registerLogin }   from './commands/login.js';
import { registerSecrets } from './commands/secrets.js';
import { registerCompletion } from './commands/completion.js';
import { registerDev }   from './commands/dev.js';
import { registerDebug } from './commands/debug.js';
// Resource management
import { registerOrgs }      from './commands/orgs.js';
import { registerProjects }  from './commands/projects.js';
import { registerEnvs }      from './commands/envs.js';
import { registerServices }  from './commands/services.js';
import { registerProviders } from './commands/providers.js';
// Traffic, cost, AI, domains
import { registerTraffic } from './commands/traffic.js';
import { registerCosts }   from './commands/costs.js';
import { registerRecs }    from './commands/recs.js';
import { registerDomains } from './commands/domains.js';
import { registerManifest } from './commands/manifest.js';
// Operations
import { registerPipelines } from './commands/pipelines.js';
import { registerBuilds }    from './commands/builds.js';
import { registerAlerts }    from './commands/alerts.js';
import { registerIncidents } from './commands/incidents.js';
import { registerBudgets }   from './commands/budgets.js';
// Team & security
import { registerMembers }   from './commands/members.js';
import { registerTokens }    from './commands/tokens.js';
import { registerAudit }     from './commands/audit.js';
// Infrastructure
import { registerDrift }     from './commands/drift.js';
import { registerPreview }   from './commands/preview.js';
import { buildClient } from './lib/client.js';

const KNOWN_COMMANDS = new Set([
  'deploy', 'logs', 'rollback', 'status', 'intent',
  'login', 'secrets', 'completion', 'dev', 'debug',
  'orgs', 'projects', 'envs', 'services', 'providers',
  'traffic', 'costs', 'recs', 'domains', 'manifest',
  // Operations
  'pipelines', 'builds', 'alerts', 'incidents', 'budgets',
  // Team & security
  'members', 'tokens', 'audit',
  // Infrastructure
  'drift', 'preview',
  'help', '--help', '-h', '--version', '-V',
]);

// ── Natural language mode ──────────────────────────────────────────────────────
// If the first arg doesn't match a known command, treat the entire arg string
// as a natural language intent and send it to the AI intent API.
async function tryNaturalLanguage(): Promise<boolean> {
  const args = process.argv.slice(2);
  if (args.length === 0) return false;

  const firstArg = args[0];
  if (firstArg.startsWith('-') || KNOWN_COMMANDS.has(firstArg)) {
    return false; // Standard command, let Commander handle it
  }

  // Treat as NL intent
  const intentText = args.join(' ');
  console.log(`[AW3] Natural language mode: "${intentText}"`);
  console.log('[AW3] Sending to AI intent API...\n');

  try {
    const client = buildClient({});
    const result = await (client as any).post('/deployments/intent', { intent: intentText });

    console.log('AI Intent Analysis:');
    console.log('─'.repeat(50));

    if (result.plan) {
      console.log('Execution plan:');
      const plan = result.plan;
      if (plan.action) console.log(`  Action:    ${plan.action}`);
      if (plan.serviceId) console.log(`  Service:   ${plan.serviceId}`);
      if (plan.environment) console.log(`  Env:       ${plan.environment}`);
      if (plan.strategy) console.log(`  Strategy:  ${plan.strategy}`);
      if (plan.canaryPercent) console.log(`  Canary:    ${plan.canaryPercent}%`);
    }

    if (result.description) {
      console.log(`\nPlan: ${result.description}`);
    }

    if (result.deploymentId) {
      console.log(`\nDeployment started: ${result.deploymentId}`);
      console.log(`Track with: aw3 status --service ${result.serviceId ?? '<serviceId>'}`);
    } else if (result.executed === false) {
      console.log('\nPlan generated (dry run). Pass --execute to apply.');
    } else {
      console.log('\nResponse:', JSON.stringify(result, null, 2));
    }

    return true;
  } catch (err: any) {
    if (err.message?.includes('auth') || err.message?.includes('401')) {
      console.error('[AW3] Not authenticated. Run: aw3 login');
    } else {
      console.error(`[AW3] Intent failed: ${err.message}`);
    }
    process.exit(1);
  }
}

async function main() {
  // Try NL mode first
  const handled = await tryNaturalLanguage();
  if (handled) return;

  const program = new Command();

  program
    .name('aw3')
    .description(
      'AW3 multi-cloud deployment control plane CLI\n\n' +
      'Natural language mode: If your first argument is not a known command,\n' +
      'it\'s sent to the AI intent API automatically.\n\n' +
      'Example: aw3 "deploy main to production with blue-green"'
    )
    .version('1.0.0')
    .addHelpText('after', `
Examples:
  $ aw3 login
  $ aw3 manifest init                          # create aw3.yaml
  $ aw3 manifest                               # deploy from aw3.yaml
  $ aw3 manifest --dry-run                     # preview deployment plan
  $ aw3 deploy --service my-api --commit abc123
  $ aw3 logs --service my-api --follow
  $ aw3 rollback --service my-api
  $ aw3 status --all
  $ aw3 pipelines run pipe-abc123              # trigger a pipeline
  $ aw3 builds list --service my-api           # view CI builds
  $ aw3 alerts list                            # view alert rules
  $ aw3 incidents list                         # view open incidents
  $ aw3 budgets list                           # view spend budgets
  $ aw3 members list                           # view team members
  $ aw3 tokens create --name ci --scopes deployments:write
  $ aw3 audit list --limit 20                  # view audit log
  $ aw3 drift list                             # check for drift
  $ aw3 preview list                           # view preview environments
  $ aw3 dev --generate-compose --offline       # generate docker-compose.dev.yml
  $ aw3 dev --provider aws
  $ aw3 debug my-api
  $ aw3 completion install                     # auto-install shell completion
  $ aw3 "deploy main branch to staging"        # NL mode
    `);

  // Auth
  registerLogin(program);

  // Deployments
  registerDeploy(program);
  registerLogs(program);
  registerRollback(program);
  registerStatus(program);
  registerIntent(program);

  // Secrets
  registerSecrets(program);

  // Resources
  registerOrgs(program);
  registerProjects(program);
  registerEnvs(program);
  registerServices(program);
  registerProviders(program);

  // Traffic, cost, AI, domains
  registerTraffic(program);
  registerCosts(program);
  registerRecs(program);
  registerDomains(program);

  // Manifest-driven deployments
  registerManifest(program);

  // Operations
  registerPipelines(program);
  registerBuilds(program);
  registerAlerts(program);
  registerIncidents(program);
  registerBudgets(program);

  // Team & security
  registerMembers(program);
  registerTokens(program);
  registerAudit(program);

  // Infrastructure
  registerDrift(program);
  registerPreview(program);

  // Dev & tooling
  registerCompletion(program);
  registerDev(program);
  registerDebug(program);

  program.parse(process.argv);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
