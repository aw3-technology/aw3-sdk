/**
 * AW3 manifest reader — parses aw3.yaml from the current working directory.
 * Uses a minimal YAML parser (no external deps beyond what ships with Node).
 */

import fs from 'fs';
import path from 'path';

export type ServiceType = 'web' | 'worker' | 'cron' | 'static';
export type DeployStrategy = 'rolling' | 'blue-green' | 'canary' | 'recreate';

export interface ManifestService {
  name: string;
  type?: ServiceType;
  runtime?: string;
  build?: {
    command?: string;
    output?: string;
    dockerfile?: string;
    dockerContext?: string;
    args?: Record<string, string>;
  };
  start?: {
    command?: string;
    port?: number;
    protocol?: string;
  };
  env?: Record<string, string>;
  resources?: {
    memory?: string;
    cpu?: number;
    disk?: string;
    gpu?: string;
  };
  health?: {
    path?: string;
    interval?: number;
    timeout?: number;
    unhealthyThreshold?: number;
    startPeriod?: number;
  };
  deploy?: {
    strategy?: DeployStrategy;
    canaryWeight?: number;
    rollbackOnFailure?: boolean;
    minHealthy?: number;
    timeout?: number;
  };
  scaling?: {
    min?: number;
    max?: number;
    targetCpu?: number;
    targetMemory?: number;
    scaleToZero?: boolean;
  };
  domains?: string[];
  regions?: string[];
  provider?: string;
  cron?: {
    schedule: string;
    timezone?: string;
  };
  secrets?: Array<{ name: string; envVar?: string }>;
}

export interface AW3Manifest {
  version: string;
  app?: string;
  service?: ManifestService;
  services?: ManifestService[];
}

const MANIFEST_NAMES = ['aw3.yaml', 'aw3.yml', '.aw3.yaml', '.aw3.yml'];

export function findManifestPath(cwd?: string): string | null {
  const dir = cwd ?? process.cwd();
  for (const name of MANIFEST_NAMES) {
    const p = path.join(dir, name);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

/**
 * Parse a minimal YAML string into a plain object.
 * Handles the subset of YAML used in aw3.yaml manifests:
 * - key: value (scalars, numbers, booleans)
 * - nested mappings (via indentation)
 * - sequence items starting with "- "
 * - inline key: value pairs in flow sequences: [{name: foo, envVar: BAR}]
 *
 * For robust production usage, install js-yaml and replace this parser.
 */
export function parseYaml(content: string): Record<string, unknown> {
  // Try to use js-yaml if available (installed in many Node projects)
  try {
    // Dynamic require so we don't hard-depend on it
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const jsYaml = require('js-yaml');
    return jsYaml.load(content) as Record<string, unknown>;
  } catch {
    // Fall through to built-in minimal parser
  }

  return _minimalParse(content);
}

function _minimalParse(content: string): Record<string, unknown> {
  const lines = content
    .split('\n')
    .map((l) => l.replace(/\r$/, ''))
    .filter((l) => !/^\s*#/.test(l)); // strip comments

  const root: Record<string, unknown> = {};
  type StackFrame = { obj: Record<string, unknown> | unknown[]; indent: number; key?: string };
  const stack: StackFrame[] = [{ obj: root, indent: -1 }];

  function currentObj(): Record<string, unknown> | unknown[] {
    return stack[stack.length - 1].obj;
  }

  function setVal(key: string, val: unknown): void {
    const obj = currentObj();
    if (Array.isArray(obj)) {
      // Should not happen — arrays use list items
    } else {
      (obj as Record<string, unknown>)[key] = val;
    }
  }

  function coerce(raw: string): unknown {
    const s = raw.trim();
    if (s === 'true') return true;
    if (s === 'false') return false;
    if (s === 'null' || s === '~') return null;
    if (/^-?\d+$/.test(s)) return parseInt(s, 10);
    if (/^-?\d+\.\d+$/.test(s)) return parseFloat(s);
    // Strip surrounding quotes
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
      return s.slice(1, -1);
    }
    return s;
  }

  for (const rawLine of lines) {
    if (rawLine.trim() === '' || rawLine.trim() === '---') continue;

    const indent = rawLine.search(/\S/);
    const line = rawLine.trim();

    // Pop stack frames that are deeper than current indent
    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }

    if (line.startsWith('- ')) {
      // Sequence item
      const itemStr = line.slice(2).trim();

      // Ensure current obj has an array for the parent key
      const parent = stack[stack.length - 1];
      let arr: unknown[];
      if (parent.key && !Array.isArray((stack[stack.length - 2]?.obj as Record<string, unknown>)?.[parent.key])) {
        arr = [];
        (stack[stack.length - 2]?.obj as Record<string, unknown>)[parent.key] = arr;
        parent.obj = arr;
      } else {
        arr = currentObj() as unknown[];
      }

      if (itemStr.includes(':')) {
        // Inline mapping like: - name: foo
        const nested: Record<string, unknown> = {};
        // Parse simple key: value within the item
        for (const part of itemStr.split(',')) {
          const ci = part.indexOf(':');
          if (ci > -1) {
            const k = part.slice(0, ci).trim();
            const v = part.slice(ci + 1).trim();
            nested[k] = coerce(v);
          }
        }
        arr.push(nested);
      } else {
        arr.push(coerce(itemStr));
      }
    } else if (line.includes(':')) {
      const ci = line.indexOf(':');
      const key = line.slice(0, ci).trim();
      const rest = line.slice(ci + 1).trim();

      if (rest === '' || rest === '|' || rest === '>') {
        // Nested mapping — push a new object onto the stack
        const newObj: Record<string, unknown> = {};
        setVal(key, newObj);
        stack.push({ obj: newObj, indent, key });
      } else {
        setVal(key, coerce(rest));
      }
    }
  }

  return root;
}

export function readManifest(cwd?: string): AW3Manifest | null {
  const manifestPath = findManifestPath(cwd);
  if (!manifestPath) return null;

  let raw: string;
  try {
    raw = fs.readFileSync(manifestPath, 'utf8');
  } catch (err) {
    throw new Error(`Could not read manifest at ${manifestPath}: ${(err as Error).message}`);
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = parseYaml(raw);
  } catch (err) {
    throw new Error(`Failed to parse ${manifestPath}: ${(err as Error).message}`);
  }

  if (!parsed.version) {
    throw new Error(`${path.basename(manifestPath)} must have a top-level 'version' field`);
  }

  return parsed as unknown as AW3Manifest;
}

export function getManifestServices(manifest: AW3Manifest): ManifestService[] {
  if (manifest.services && manifest.services.length > 0) {
    return manifest.services;
  }
  if (manifest.service) {
    return [manifest.service];
  }
  return [];
}
