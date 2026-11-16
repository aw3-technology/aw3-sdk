/**
 * aw3 manifest — Deploy services declared in aw3.yaml
 *
 * Reads the manifest from the current directory and triggers deployments
 * for every declared service (or a specific one via --service).
 *
 * Usage:
 *   aw3 manifest              # Deploy all services in aw3.yaml
 *   aw3 manifest --service api # Deploy only the 'api' service
 *   aw3 manifest --dry-run    # Print what would be deployed
 *   aw3 manifest --validate   # Validate aw3.yaml syntax only
 *   aw3 manifest init         # Create a starter aw3.yaml in the current directory
 */

import type { Command } from 'commander';
import fs from 'fs';
import path from 'path';
import { buildClient } from '../lib/client.js';
import { c, spin, bail } from '../lib/ui.js';
import {
  readManifest,
  findManifestPath,
  getManifestServices,
  type ManifestService,
  type AW3Manifest,
} from '../lib/readManifest.js';

export function registerManifest(program: Command): void {
  const cmd = program
    .command('manifest')
    .description(
      'Deploy services defined in aw3.yaml\n\n' +
      'Reads the deployment manifest from the current directory and triggers\n' +
      'deployments for every declared service.\n\n' +
      'Examples:\n' +
      '  aw3 manifest                    # Deploy all services in aw3.yaml\n' +
      '  aw3 manifest --service api      # Deploy only the \'api\' service\n' +
      '  aw3 manifest --dry-run          # Print what would happen (no changes)\n' +
      '  aw3 manifest --validate         # Validate aw3.yaml syntax\n' +
      '  aw3 manifest init               # Create a starter aw3.yaml',
    )
    .option('--service <name>', 'Deploy only the named service from the manifest')
    .option('--dry-run', 'Print deployment plan without executing')
    .option('--validate', 'Validate manifest syntax and exit')
    .option('--file <path>', 'Path to manifest file (default: aw3.yaml in cwd)')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>', 'API base URL (overrides config/env)')
    .option('--json', 'Output JSON')
    .action(async (opts: {
      service?: string;
      dryRun?: boolean;
      validate?: boolean;
      file?: string;
      token?: string;
      url?: string;
      json?: boolean;
    }) => {
      // ── Load manifest ──────────────────────────────────────────────────────
      let manifest: AW3Manifest;
      try {
        if (opts.file) {
          const raw = fs.readFileSync(opts.file, 'utf8');
          const { parseYaml } = await import('../lib/readManifest.js');
          const parsed = parseYaml(raw);
          manifest = parsed as unknown as AW3Manifest;
        } else {
          const m = readManifest();
          if (!m) {
            console.error(c.error('✗') + '  No aw3.yaml found in current directory.');
            console.error('');
            console.error('  Create one with: ' + c.bold('aw3 manifest init'));
            console.error('  Or see the schema at: https://aw3.app/docs/manifest');
            process.exit(1);
          }
          manifest = m;
        }
      } catch (err) {
        bail(`Manifest error: ${(err as Error).message}`);
      }

      if (opts.validate) {
        // Just validate and exit
        const services = getManifestServices(manifest);
        console.log(c.success('✓') + `  Manifest valid — ${services.length} service(s) defined`);
        for (const svc of services) {
          console.log(`    · ${c.bold(svc.name)} (${svc.type ?? 'web'})`);
        }
        return;
      }

      // ── Select services ────────────────────────────────────────────────────
      let services = getManifestServices(manifest);
      if (services.length === 0) {
        bail('Manifest defines no services. Add a "service:" or "services:" block.');
      }

      if (opts.service) {
        services = services.filter((s) => s.name === opts.service);
        if (services.length === 0) {
          bail(`No service named '${opts.service}' found in manifest. Available: ${getManifestServices(manifest).map((s) => s.name).join(', ')}`);
        }
      }

      // ── Dry run ────────────────────────────────────────────────────────────
      if (opts.dryRun) {
        console.log(c.bold('\nDeployment plan (dry run)'));
        console.log('─'.repeat(50));
        console.log(`  App:      ${manifest.app ?? '<unnamed>'}`);
        console.log(`  Services: ${services.length}`);
        console.log('');

        for (const svc of services) {
          console.log(`  ${c.bold(svc.name)}`);
          console.log(`    Type:     ${svc.type ?? 'web'}`);
          if (svc.runtime) console.log(`    Runtime:  ${svc.runtime}`);
          if (svc.build?.command) console.log(`    Build:    ${svc.build.command}`);
          if (svc.start?.command) console.log(`    Start:    ${svc.start.command}`);
          if (svc.deploy?.strategy) console.log(`    Strategy: ${svc.deploy.strategy}`);
          if (svc.regions?.length) console.log(`    Regions:  ${svc.regions.join(', ')}`);
          console.log('');
        }

        console.log(c.dim('Run without --dry-run to apply.'));
        return;
      }

      // ── Deploy ─────────────────────────────────────────────────────────────
      const overrides: { token?: string; baseUrl?: string } = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url) overrides.baseUrl = opts.url;

      let client: ReturnType<typeof buildClient>;
      try {
        client = buildClient(overrides);
      } catch (err) {
        bail((err as Error).message);
      }

      console.log('');
      console.log(c.bold(`Deploying from aw3.yaml${manifest.app ? ' · ' + manifest.app : ''}`));
      console.log('─'.repeat(50));

      const results: Array<{ name: string; id?: string; status: string; error?: string }> = [];

      for (const svc of services) {
        const s = spin(`Deploying ${c.bold(svc.name)}…`);

        try {
          const payload = buildDeployPayload(svc);
          const result = await (client as any).post('/deployments', payload);

          const depId: string = result?.deployment?.id ?? result?.id ?? 'unknown';
          s.succeed(`${c.success(svc.name)} — deployment ${c.dim(depId.slice(0, 8))}`);
          results.push({ name: svc.name, id: depId, status: 'started' });
        } catch (err: any) {
          const message = err?.message ?? 'Unknown error';
          s.fail(`${c.error(svc.name)} — ${c.dim(message)}`);
          results.push({ name: svc.name, status: 'failed', error: message });
        }
      }

      console.log('');

      if (opts.json) {
        console.log(JSON.stringify(results, null, 2));
        return;
      }

      const failed = results.filter((r) => r.status === 'failed');
      if (failed.length > 0) {
        console.error(c.error(`${failed.length} service(s) failed to deploy.`));
        process.exit(1);
      }

      console.log(c.dim(`Track progress: aw3 status --service <serviceId>`));
    });

  // ── Sub-command: aw3 manifest init ──────────────────────────────────────
  cmd
    .command('init')
    .description('Create a starter aw3.yaml in the current directory')
    .option('--type <type>', 'Service type (web|worker|cron|static)', 'web')
    .option('--runtime <runtime>', 'Runtime (node|python|go|ruby|java|docker)', 'node')
    .option('--force', 'Overwrite existing aw3.yaml')
    .action(async (opts: { type?: string; runtime?: string; force?: boolean }) => {
      const manifestPath = path.join(process.cwd(), 'aw3.yaml');

      if (fs.existsSync(manifestPath) && !opts.force) {
        console.error(c.error('✗') + '  aw3.yaml already exists. Use --force to overwrite.');
        process.exit(1);
      }

      const appName = path.basename(process.cwd()).toLowerCase().replace(/[^a-z0-9-]/g, '-');
      const template = generateManifestTemplate(appName, opts.type ?? 'web', opts.runtime ?? 'node');

      fs.writeFileSync(manifestPath, template, 'utf8');
      console.log(c.success('✓') + '  Created ' + c.bold('aw3.yaml'));
      console.log('');
      console.log('  Edit aw3.yaml to configure your deployment, then run:');
      console.log('    ' + c.bold('aw3 manifest --validate') + '    (validate syntax)');
      console.log('    ' + c.bold('aw3 manifest --dry-run') + '     (preview)');
      console.log('    ' + c.bold('aw3 manifest') + '               (deploy)');
      console.log('');
      console.log(c.dim('Schema docs: https://aw3.app/docs/manifest'));
    });
}

function buildDeployPayload(svc: ManifestService): string {
  const obj: Record<string, unknown> = {
    serviceName: svc.name,
    serviceType: svc.type ?? 'web',
  };

  if (svc.runtime)            obj.runtime = svc.runtime;
  if (svc.build?.command)     obj.buildCommand = svc.build.command;
  if (svc.start?.command)     obj.startCommand = svc.start.command;
  if (svc.start?.port)        obj.port = svc.start.port;
  if (svc.deploy?.strategy)   obj.strategy = svc.deploy.strategy;
  if (svc.regions?.length)    obj.regions = svc.regions;
  if (svc.provider)           obj.provider = svc.provider;
  if (svc.env)                obj.envVars = Object.entries(svc.env).map(([k, v]) => ({ key: k, value: v }));

  if (svc.resources) {
    obj.resources = {
      memory: svc.resources.memory,
      cpu: svc.resources.cpu,
    };
  }

  if (svc.scaling) {
    obj.scaling = {
      minInstances: svc.scaling.min,
      maxInstances: svc.scaling.max,
      targetCpuPercent: svc.scaling.targetCpu,
    };
  }

  return JSON.stringify(obj);
}

function generateManifestTemplate(appName: string, type: string, runtime: string): string {
  const startCommands: Record<string, string> = {
    node:   'node dist/index.js',
    python: 'gunicorn app:app',
    go:     './bin/server',
    ruby:   'bundle exec ruby app.rb',
    java:   'java -jar target/app.jar',
    docker: '',
  };

  const buildCommands: Record<string, string> = {
    node:   'npm run build',
    python: 'pip install -r requirements.txt',
    go:     'go build -o bin/server ./cmd/server',
    ruby:   'bundle install',
    java:   'mvn package -DskipTests',
    docker: '',
  };

  const ports: Record<string, number> = {
    node: 3000, python: 8000, go: 8080, ruby: 4567, java: 8080, docker: 3000,
  };

  const buildCmd = buildCommands[runtime] ?? 'npm run build';
  const startCmd = startCommands[runtime] ?? 'node dist/index.js';
  const port     = ports[runtime] ?? 3000;

  const buildBlock = buildCmd
    ? `  build:\n    command: ${buildCmd}\n\n`
    : '';

  const cronBlock = type === 'cron'
    ? `\n  cron:\n    schedule: "0 * * * *"   # Every hour\n    timezone: UTC\n`
    : '';

  return `version: "1"
app: ${appName}

service:
  name: ${appName}
  type: ${type}
  runtime: ${runtime}

${buildBlock}  start:
    command: ${startCmd}
    port: ${port}

  env:
    NODE_ENV: production   # Add static env vars here
    # Sensitive values: use AW3 dashboard → Secrets

  resources:
    memory: 512Mi
    cpu: 0.5

  health:
    path: /health
    interval: 30
    timeout: 5

  deploy:
    strategy: rolling       # rolling | blue-green | canary | recreate
    rollbackOnFailure: true

  scaling:
    min: 1
    max: 5
    targetCpu: 70
${cronBlock}
  # domains:
  #   - ${appName}.example.com

  # regions:
  #   - us-east-1
  #   - eu-west-1
`;
}
