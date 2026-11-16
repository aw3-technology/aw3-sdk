/**
 * aw3 dev — Start local cloud emulator
 *
 * Starts a local environment that mocks the target provider:
 *   - Local Fastify proxy (port 4000)
 *   - MinIO for object storage (port 9000)
 *   - Local Redis (port 6379)
 *   - Local PostgreSQL (port 5432)
 *   - Generates .env.local with credentials pointing to local services
 *   - Optionally generates docker-compose.dev.yml
 *
 * Examples:
 *   aw3 dev
 *   aw3 dev --port 4001 --provider aws
 *   aw3 dev --generate-compose
 *   aw3 dev --no-db --no-redis
 */

import type { Command } from 'commander';
import { randomBytes } from 'node:crypto';
import { buildClient } from '../lib/client.js';
import { c } from '../lib/ui.js';
import { readManifest, getManifestServices, type ManifestService } from '../lib/readManifest.js';

type DevOptions = {
  port?: string;
  provider?: string;
  noDb?: boolean;
  noRedis?: boolean;
  generateCompose?: boolean;
  offline?: boolean;
  token?: string;
  url?: string;
};

export function registerDev(program: Command): void {
  program
    .command('dev')
    .description(
      'Start local cloud emulator for development\n\n' +
      'Spins up local services that mock your cloud provider:\n' +
      '  - AW3 proxy server (default port 4000)\n' +
      '  - MinIO object storage (port 9000)\n' +
      '  - Local Redis & PostgreSQL\n' +
      '  - Generates .env.local with all credentials\n\n' +
      'Examples:\n' +
      '  aw3 dev                          # Start all emulated services\n' +
      '  aw3 dev --port 4001              # Use custom port\n' +
      '  aw3 dev --provider aws           # Mock AWS provider\n' +
      '  aw3 dev --generate-compose       # Create docker-compose.dev.yml\n' +
      '  aw3 dev --no-db --no-redis       # Only start proxy',
    )
    .option('--port <port>', 'Local proxy port (default: 4000)', '4000')
    .option('--provider <provider>', 'Cloud provider to emulate (aws|gcp|azure|do)', 'aws')
    .option('--no-db', 'Skip local PostgreSQL emulation')
    .option('--no-redis', 'Skip local Redis emulation')
    .option('--generate-compose', 'Generate docker-compose.dev.yml and exit')
    .option('--offline', 'Generate docker-compose.dev.yml locally without calling the API (reads aw3.yaml)')
    .option('--token <token>', 'API token (overrides config/env)')
    .option('--url <url>', 'API base URL (overrides config/env)')
    .action(async (opts: DevOptions) => {
      const portNum = parseInt(opts.port ?? '4000', 10);
      if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
        console.error(`--port must be 1–65535 (got "${opts.port}")`);
        process.exit(1);
      }

      const overrides: { token?: string; baseUrl?: string } = {};
      if (opts.token) overrides.token = opts.token;
      if (opts.url) overrides.baseUrl = opts.url;

      const client = buildClient(overrides);

      if (opts.generateCompose) {
        if (opts.offline) {
          // ── Offline: generate locally from aw3.yaml ────────────────────────
          const manifest = readManifest();
          const composeContent = generateLocalCompose({
            manifest: manifest ?? undefined,
            port: portNum,
            provider: opts.provider ?? 'aws',
            includeDb: !opts.noDb,
            includeRedis: !opts.noRedis,
          });
          const fsSync = await import('fs');
          fsSync.writeFileSync('docker-compose.dev.yml', composeContent, 'utf8');
          console.log(c.success('✓') + '  Created docker-compose.dev.yml  ' + c.dim('(offline, from aw3.yaml)'));
          console.log('');
          console.log('  Start:  ' + c.bold('docker compose -f docker-compose.dev.yml up -d'));
          console.log('  Stop:   ' + c.bold('docker compose -f docker-compose.dev.yml down'));
          console.log('  Logs:   ' + c.bold('docker compose -f docker-compose.dev.yml logs -f'));
          return;
        }

        // ── Online: ask the API ────────────────────────────────────────────
        console.log('Generating docker-compose.dev.yml...');
        try {
          const result = await (client as any).post('/emulator/generate-compose', {
            port: portNum,
            provider: opts.provider ?? 'aws',
            includeDb: !opts.noDb,
            includeRedis: !opts.noRedis,
          });
          const composeContent = result.compose ?? result.content ?? '';
          const fs = await import('fs');
          fs.writeFileSync('docker-compose.dev.yml', composeContent, 'utf8');
          console.log('Created docker-compose.dev.yml');
          console.log('\nStart with: docker compose -f docker-compose.dev.yml up -d');
        } catch (err: any) {
          console.warn('API unavailable — falling back to offline compose generation...');
          const manifest = readManifest();
          const composeContent = generateLocalCompose({
            manifest: manifest ?? undefined,
            port: portNum,
            provider: opts.provider ?? 'aws',
            includeDb: !opts.noDb,
            includeRedis: !opts.noRedis,
          });
          const fsSync = await import('fs');
          fsSync.writeFileSync('docker-compose.dev.yml', composeContent, 'utf8');
          console.log(c.success('✓') + '  Created docker-compose.dev.yml  ' + c.dim('(offline fallback)'));
          console.log('\nStart with: docker compose -f docker-compose.dev.yml up -d');
        }
        return;
      }

      console.log('Starting local cloud emulator...');
      console.log(`  Provider:    ${opts.provider ?? 'aws'}`);
      console.log(`  Proxy port:  ${opts.port ?? 4000}`);
      console.log(`  PostgreSQL:  ${opts.noDb ? 'disabled' : 'enabled'}`);
      console.log(`  Redis:       ${opts.noRedis ? 'disabled' : 'enabled'}`);
      console.log('');

      try {
        const result = await (client as any).post('/emulator/start', {
          port: portNum,
          provider: opts.provider ?? 'aws',
          includeDb: !opts.noDb,
          includeRedis: !opts.noRedis,
        });

        const { emulatorId, services, envFile } = result;

        console.log(`Emulator started (ID: ${emulatorId})`);
        console.log('');
        console.log('Services:');
        for (const svc of (services ?? [])) {
          console.log(`  ${svc.name.padEnd(20)} ${svc.url}`);
        }

        if (envFile) {
          const fs = await import('fs');
          fs.writeFileSync('.env.local', envFile, 'utf8');
          console.log('');
          console.log('Created .env.local with local service credentials.');
        }

        console.log('');
        console.log('Emulator is running. Press Ctrl+C to stop.');

        // Handle stop on Ctrl+C
        process.on('SIGINT', async () => {
          console.log('\nStopping emulator...');
          try {
            await (client as any).post('/emulator/stop', { emulatorId });
            console.log('Emulator stopped.');
          } catch {
            // Ignore stop errors
          }
          process.exit(0);
        });

        // Keep process alive
        await new Promise<void>(() => {}); // Wait indefinitely until killed
      } catch (err: any) {
        console.error('Failed to start emulator:', err.message);
        console.error('\nMake sure your AW3 API server is running and the emulator service is available.');
        console.error('You can also run locally with Docker:');
        console.error('  aw3 dev --generate-compose --offline && docker compose -f docker-compose.dev.yml up -d');
        process.exit(1);
      }
    });
}

// ── Local Docker Compose generator ──────────────────────────────────────────

interface ComposeOptions {
  manifest?: import('../lib/readManifest.js').AW3Manifest;
  port: number;
  provider: string;
  includeDb: boolean;
  includeRedis: boolean;
}

// One random password per generated compose file, shared by its local Postgres/MinIO
// containers. Never a fixed default: generated files get committed and copied around.
const localSecret = randomBytes(12).toString('hex');

function generateLocalCompose(opts: ComposeOptions): string {
  const { manifest, port, includeDb, includeRedis } = opts;
  const services = manifest ? getManifestServices(manifest) : [];
  const appName = manifest?.app ?? 'app';

  const lines: string[] = [
    '# AW3 local development environment',
    `# Generated by: aw3 dev --generate-compose --offline`,
    `# App: ${appName}`,
    '#',
    '# Usage:',
    '#   docker compose -f docker-compose.dev.yml up -d',
    '#   docker compose -f docker-compose.dev.yml logs -f',
    '#   docker compose -f docker-compose.dev.yml down',
    '',
    'version: "3.9"',
    '',
    'services:',
  ];

  // ── Application services from aw3.yaml ──────────────────────────────────
  if (services.length > 0) {
    for (const svc of services) {
      const svcPort = svc.start?.port ?? 3000;
      const svcName = svc.name;
      const runtime = svc.runtime ?? 'node';
      const image = runtimeImage(runtime);
      const buildCmd = svc.build?.command;
      const startCmd = svc.start?.command ?? defaultStartCmd(runtime);
      const mem = svc.resources?.memory ?? '512m';
      const envVars = svc.env ?? {};

      lines.push(`  ${svcName}:`);
      if (svc.build?.dockerfile) {
        lines.push(`    build:`);
        lines.push(`      context: ${svc.build.dockerContext ?? '.'}`);
        lines.push(`      dockerfile: ${svc.build.dockerfile}`);
      } else {
        lines.push(`    image: ${image}`);
      }
      lines.push(`    container_name: ${appName}-${svcName}`);

      if (svc.type === 'web') {
        lines.push(`    ports:`);
        lines.push(`      - "${svcPort}:${svcPort}"`);
      }

      lines.push(`    environment:`);
      lines.push(`      - NODE_ENV=development`);
      lines.push(`      - PORT=${svcPort}`);
      if (includeDb) {
        lines.push(`      - DATABASE_URL=postgresql://aw3:${localSecret}@db:5432/aw3_dev`);
      }
      if (includeRedis) {
        lines.push(`      - REDIS_URL=redis://redis:6379`);
      }
      for (const [k, v] of Object.entries(envVars)) {
        lines.push(`      - ${k}=${v}`);
      }

      if (buildCmd || startCmd) {
        const cmdParts: string[] = [];
        if (buildCmd) cmdParts.push(buildCmd);
        if (startCmd) cmdParts.push(startCmd);
        lines.push(`    command: sh -c "${cmdParts.join(' && ')}"`);
      }

      lines.push(`    deploy:`);
      lines.push(`      resources:`);
      lines.push(`        limits:`);
      lines.push(`          memory: ${mem}`);

      const depends: string[] = [];
      if (includeDb)    depends.push('db');
      if (includeRedis) depends.push('redis');
      if (depends.length > 0) {
        lines.push(`    depends_on:`);
        for (const d of depends) lines.push(`      - ${d}`);
      }

      lines.push(`    volumes:`);
      lines.push(`      - .:/app`);
      lines.push(`      - /app/node_modules`);
      lines.push(`    working_dir: /app`);
      lines.push(`    restart: unless-stopped`);
      lines.push('');
    }
  } else {
    // ── Generic app service when no aw3.yaml exists ────────────────────────
    lines.push(`  ${appName}:`);
    lines.push(`    build: .`);
    lines.push(`    container_name: ${appName}`);
    lines.push(`    ports:`);
    lines.push(`      - "${port}:${port}"`);
    lines.push(`    environment:`);
    lines.push(`      - NODE_ENV=development`);
    lines.push(`      - PORT=${port}`);
    if (includeDb)    lines.push(`      - DATABASE_URL=postgresql://aw3:${localSecret}@db:5432/aw3_dev`);
    if (includeRedis) lines.push(`      - REDIS_URL=redis://redis:6379`);
    lines.push(`    volumes:`);
    lines.push(`      - .:/app`);
    lines.push(`      - /app/node_modules`);
    lines.push(`    restart: unless-stopped`);
    if (includeDb || includeRedis) {
      lines.push(`    depends_on:`);
      if (includeDb)    lines.push(`      - db`);
      if (includeRedis) lines.push(`      - redis`);
    }
    lines.push('');
  }

  // ── Infrastructure services ──────────────────────────────────────────────
  if (includeDb) {
    lines.push(`  db:`);
    lines.push(`    image: postgres:15-alpine`);
    lines.push(`    container_name: ${appName}-db`);
    lines.push(`    environment:`);
    lines.push(`      - POSTGRES_USER=aw3`);
    lines.push(`      - POSTGRES_PASSWORD=${localSecret}`);
    lines.push(`      - POSTGRES_DB=aw3_dev`);
    lines.push(`    ports:`);
    lines.push(`      - "5432:5432"`);
    lines.push(`    volumes:`);
    lines.push(`      - db_data:/var/lib/postgresql/data`);
    lines.push(`    healthcheck:`);
    lines.push(`      test: ["CMD-SHELL", "pg_isready -U aw3 -d aw3_dev"]`);
    lines.push(`      interval: 5s`);
    lines.push(`      timeout: 5s`);
    lines.push(`      retries: 5`);
    lines.push(`    restart: unless-stopped`);
    lines.push('');
  }

  if (includeRedis) {
    lines.push(`  redis:`);
    lines.push(`    image: redis:7-alpine`);
    lines.push(`    container_name: ${appName}-redis`);
    lines.push(`    ports:`);
    lines.push(`      - "6379:6379"`);
    lines.push(`    volumes:`);
    lines.push(`      - redis_data:/data`);
    lines.push(`    healthcheck:`);
    lines.push(`      test: ["CMD", "redis-cli", "ping"]`);
    lines.push(`      interval: 5s`);
    lines.push(`      timeout: 3s`);
    lines.push(`      retries: 5`);
    lines.push(`    restart: unless-stopped`);
    lines.push('');
  }

  // MinIO for S3-compatible object storage (always included)
  lines.push(`  minio:`);
  lines.push(`    image: minio/minio:latest`);
  lines.push(`    container_name: ${appName}-minio`);
  lines.push(`    command: server /data --console-address ":9001"`);
  lines.push(`    environment:`);
  lines.push(`      - MINIO_ROOT_USER=aw3_local`);
  lines.push(`      - MINIO_ROOT_PASSWORD=${localSecret}`);
  lines.push(`    ports:`);
  lines.push(`      - "9000:9000"   # S3 API`);
  lines.push(`      - "9001:9001"   # MinIO Console`);
  lines.push(`    volumes:`);
  lines.push(`      - minio_data:/data`);
  lines.push(`    restart: unless-stopped`);
  lines.push('');

  // ── Volumes ────────────────────────────────────────────────────────────
  const volumes: string[] = [];
  if (includeDb)    volumes.push('  db_data:');
  if (includeRedis) volumes.push('  redis_data:');
  volumes.push('  minio_data:');

  if (volumes.length > 0) {
    lines.push('volumes:');
    lines.push(...volumes);
    lines.push('');
  }

  lines.push('# .env.local values for this stack:');
  if (includeDb)    lines.push(`# DATABASE_URL=postgresql://aw3:${localSecret}@localhost:5432/aw3_dev`);
  if (includeRedis) lines.push('# REDIS_URL=redis://localhost:6379');
  lines.push('# S3_ENDPOINT=http://localhost:9000');
  lines.push('# S3_ACCESS_KEY=aw3_local');
  lines.push(`# S3_SECRET_KEY=${localSecret}`);

  return lines.join('\n') + '\n';
}

function runtimeImage(runtime: string): string {
  const images: Record<string, string> = {
    node:   'node:20-alpine',
    python: 'python:3.12-slim',
    go:     'golang:1.22-alpine',
    ruby:   'ruby:3.3-alpine',
    java:   'eclipse-temurin:21-jre-alpine',
    docker: 'alpine:3.19',
    static: 'nginx:alpine',
  };
  return images[runtime] ?? 'node:20-alpine';
}

function defaultStartCmd(runtime: string): string {
  const cmds: Record<string, string> = {
    node:   'node dist/index.js',
    python: 'python -m uvicorn app.main:app --host 0.0.0.0',
    go:     './bin/server',
    ruby:   'bundle exec ruby app.rb',
    java:   'java -jar target/app.jar',
  };
  return cmds[runtime] ?? 'node dist/index.js';
}
