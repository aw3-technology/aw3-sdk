import type { Command } from 'commander';
import { input, password, confirm } from '@inquirer/prompts';
import { writeConfig, DEFAULT_BASE_URL } from '../lib/config.js';
import { spin, c } from '../lib/ui.js';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { generateBashCompletion, generateZshCompletion, generateFishCompletion } from '../autocomplete.js';

const TOKEN_RE = /^aw3_[a-f0-9]{64}$/;

export function registerLogin(program: Command): void {
  program
    .command('login')
    .description('Authenticate with an AW3 API server and save credentials')
    .option('--url <url>', 'API base URL (skip prompt)')
    .option('--token <token>', 'API token (skip prompt)')
    .action(async (opts: { url?: string; token?: string }) => {
      console.log(c.bold('\nAW3 Login\n'));

      // Gather URL
      let baseUrl = opts.url;
      if (!baseUrl) {
        baseUrl = await input({
          message: 'API URL:',
          default: DEFAULT_BASE_URL,
          validate: (v) => {
            try {
              const p = new URL(v);
              if (p.protocol !== 'http:' && p.protocol !== 'https:') return 'Must be http or https';
              return true;
            } catch {
              return 'Enter a valid URL (e.g. https://app.aw3.host/api)';
            }
          },
        });
      } else {
        try {
          const p = new URL(baseUrl);
          if (p.protocol !== 'http:' && p.protocol !== 'https:') {
            console.error(c.error('✗') + '  URL must use http or https protocol.');
            process.exit(1);
          }
        } catch {
          console.error(c.error('✗') + '  Invalid URL format.');
          process.exit(1);
        }
      }

      // Gather token
      let token = opts.token;
      if (!token) {
        token = await password({
          message: 'API Token:',
          validate: (v) => TOKEN_RE.test(v) || 'Expected format: aw3_ followed by 64 hex characters',
        });
      } else if (!TOKEN_RE.test(token)) {
        console.error(c.error('✗') + '  Invalid token format. Expected: aw3_ followed by 64 hex characters.');
        process.exit(1);
      }

      const s = spin('Saving credentials…');

      try {
        writeConfig({ baseUrl, token });
        s.succeed(c.success('Logged in successfully'));
        console.log();
        console.log('  ' + c.dim('URL:  ') + c.url(baseUrl));
        console.log('  ' + c.dim('Token:') + ' ' + token.slice(0, 7) + c.dim('…'));
        console.log();
        console.log(c.dim('Credentials saved to ~/.aw3/config.json'));
        console.log();
      } catch (err) {
        s.fail(c.error('Failed to save credentials'));
        console.error(c.dim((err as Error).message));
        process.exit(1);
      }

      // ── Offer to install shell completion ──────────────────────────────────
      const shell = detectShell();
      const alreadyInstalled = isCompletionInstalled(shell);
      if (!alreadyInstalled) {
        try {
          const install = await confirm({
            message: `Install shell completion for ${shell}?`,
            default: true,
          });
          if (install) {
            await autoInstallCompletion(shell);
          } else {
            console.log(c.dim(`  You can install later with: aw3 completion install`));
          }
        } catch {
          // Non-TTY or user Ctrl-C — skip silently
        }
      }
    });
}

function detectShell(): string {
  const shellEnv = process.env.SHELL ?? '';
  if (shellEnv.includes('zsh'))  return 'zsh';
  if (shellEnv.includes('fish')) return 'fish';
  return 'bash';
}

function isCompletionInstalled(shell: string): boolean {
  const home = os.homedir();
  if (shell === 'fish') {
    return fs.existsSync(path.join(home, '.config', 'fish', 'completions', 'aw3.fish'));
  }
  if (shell === 'zsh') {
    const rc = path.join(home, '.zshrc');
    return fs.existsSync(rc) && fs.readFileSync(rc, 'utf8').includes('.aw3-completion');
  }
  const rc = path.join(home, '.bashrc');
  return fs.existsSync(rc) && fs.readFileSync(rc, 'utf8').includes('.aw3-completion');
}

async function autoInstallCompletion(shell: string): Promise<void> {
  const home = os.homedir();
  const s = spin(`Installing ${shell} completion…`);
  try {
    if (shell === 'bash') {
      const scriptPath = path.join(home, '.aw3-completion.bash');
      fs.writeFileSync(scriptPath, generateBashCompletion(), { mode: 0o644 });
      const rcPath = path.join(home, '.bashrc');
      const rc = fs.existsSync(rcPath) ? fs.readFileSync(rcPath, 'utf8') : '';
      if (!rc.includes(scriptPath)) {
        fs.appendFileSync(rcPath, `\n# AW3 CLI completion\nsource "${scriptPath}"\n`);
      }
      s.succeed(c.success('Bash completion installed') + c.dim('  (restart shell or: source ~/.bashrc)'));
    } else if (shell === 'zsh') {
      const scriptPath = path.join(home, '.aw3-completion.zsh');
      fs.writeFileSync(scriptPath, generateZshCompletion(), { mode: 0o644 });
      const rcPath = path.join(home, '.zshrc');
      const rc = fs.existsSync(rcPath) ? fs.readFileSync(rcPath, 'utf8') : '';
      if (!rc.includes(scriptPath)) {
        fs.appendFileSync(rcPath, `\n# AW3 CLI completion\nsource "${scriptPath}"\n`);
      }
      s.succeed(c.success('Zsh completion installed') + c.dim('  (restart shell or: source ~/.zshrc)'));
    } else if (shell === 'fish') {
      const fishDir = path.join(home, '.config', 'fish', 'completions');
      fs.mkdirSync(fishDir, { recursive: true });
      fs.writeFileSync(path.join(fishDir, 'aw3.fish'), generateFishCompletion(), { mode: 0o644 });
      s.succeed(c.success('Fish completion installed') + c.dim('  (active in new sessions)'));
    }
  } catch (err) {
    s.warn(c.dim(`Could not install completion: ${(err as Error).message}`));
    console.log(c.dim('  Install manually: aw3 completion install'));
  }
}
