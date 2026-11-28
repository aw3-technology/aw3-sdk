import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface AW3Config {
  baseUrl: string;
  token: string;
}

const CONFIG_DIR = path.join(os.homedir(), '.aw3');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

export function readConfig(): Partial<AW3Config> {
  let raw: string;
  try {
    raw = fs.readFileSync(CONFIG_FILE, 'utf8');
  } catch (err: any) {
    if (err.code === 'ENOENT') return {};
    // Other fs errors (permissions, etc.) — treat as no config but surface it
    process.stderr.write(`Warning: could not read config file (${err.message})\n`);
    return {};
  }
  // #77: distinguish corrupt JSON from missing file so users know to fix it
  try {
    return JSON.parse(raw) as Partial<AW3Config>;
  } catch {
    process.stderr.write(
      `Warning: config file at ${CONFIG_FILE} contains invalid JSON and will be ignored.\n` +
      `Run \`aw3 login\` to recreate it.\n`,
    );
    return {};
  }
}

export function writeConfig(config: Partial<AW3Config>): void {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  const existing = readConfig();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify({ ...existing, ...config }, null, 2), 'utf8');
  fs.chmodSync(CONFIG_FILE, 0o600);
}

/** The hosted AW3 Host API; override with --url, AW3_URL or `aw3 login` for self-hosted. */
export const DEFAULT_BASE_URL = 'https://app.aw3.host/api';

/**
 * Resolve the final config from (in priority order):
 *  1. CLI flags (passed as overrides)
 *  2. Environment variables AW3_TOKEN, AW3_URL
 *  3. ~/.aw3/config.json
 *
 * #78: Throws an Error instead of calling process.exit() so callers can handle
 * config errors programmatically (e.g. in tests or wrapper scripts).
 */
export function resolveConfig(overrides: Partial<AW3Config> = {}): AW3Config {
  const file = readConfig();

  const baseUrl =
    overrides.baseUrl ??
    process.env['AW3_URL'] ??
    file.baseUrl ??
    DEFAULT_BASE_URL;

  const token =
    overrides.token ??
    process.env['AW3_TOKEN'] ??
    file.token;

  if (!token) {
    throw new Error(
      'No API token configured. Run `aw3 login` or set the AW3_TOKEN environment variable.',
    );
  }

  return { baseUrl, token };
}
