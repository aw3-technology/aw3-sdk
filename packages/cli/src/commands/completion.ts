/**
 * aw3 completion — Generate and install shell completion scripts
 *
 * Usage:
 *   aw3 completion bash       # Output bash completion script
 *   aw3 completion zsh        # Output zsh completion script
 *   aw3 completion fish       # Output fish completion script
 *   aw3 completion install    # Auto-detect shell and install
 */

import type { Command } from 'commander';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execSync } from 'child_process';
import {
  generateBashCompletion,
  generateZshCompletion,
  generateFishCompletion,
  getInstallInstructions,
} from '../autocomplete.js';

function detectShell(): string {
  const shellEnv = process.env.SHELL ?? '';
  if (shellEnv.includes('zsh')) return 'zsh';
  if (shellEnv.includes('fish')) return 'fish';
  return 'bash';
}

export function registerCompletion(program: Command): void {
  const cmd = program
    .command('completion [shell]')
    .description(
      'Generate or install shell completion scripts\n\n' +
      'Examples:\n' +
      '  aw3 completion bash           # Print bash completion script\n' +
      '  aw3 completion zsh            # Print zsh completion script\n' +
      '  aw3 completion fish           # Print fish completion script\n' +
      '  aw3 completion install        # Auto-detect shell and install\n' +
      '  aw3 completion install --shell zsh  # Install for specific shell\n\n' +
      'Quick setup:\n' +
      '  source <(aw3 completion bash)   # bash\n' +
      '  source <(aw3 completion zsh)    # zsh',
    )
    .option('--shell <shell>', 'Target shell (bash|zsh|fish)')
    .action(async (shellArg: string | undefined, opts: { shell?: string }) => {
      const shell = shellArg ?? opts.shell ?? detectShell();

      if (shell === 'install') {
        // aw3 completion install
        await installCompletion(opts.shell ?? detectShell());
        return;
      }

      switch (shell) {
        case 'bash':
          process.stdout.write(generateBashCompletion());
          break;
        case 'zsh':
          process.stdout.write(generateZshCompletion());
          break;
        case 'fish':
          process.stdout.write(generateFishCompletion());
          break;
        default: {
          const { instructions } = getInstallInstructions(shell);
          if (instructions.startsWith('Unknown')) {
            console.error(`Unknown shell: ${shell}`);
            console.error('Supported shells: bash, zsh, fish');
            process.exit(1);
          }
          process.stdout.write(instructions);
          break;
        }
      }
    });

  // Sub-command: aw3 completion install
  cmd
    .command('install')
    .description('Auto-install completion into your shell rc file')
    .option('--shell <shell>', 'Target shell (bash|zsh|fish). Auto-detected if not specified.')
    .action(async (opts: { shell?: string }) => {
      await installCompletion(opts.shell ?? detectShell());
    });
}

async function installCompletion(shell: string): Promise<void> {
  const homeDir = os.homedir();

  switch (shell) {
    case 'bash': {
      const scriptPath = path.join(homeDir, '.aw3-completion.bash');
      const rcPath = path.join(homeDir, '.bashrc');
      const script = generateBashCompletion();

      try {
        fs.writeFileSync(scriptPath, script, { mode: 0o644 });
      } catch (err) {
        console.error(`Failed to write completion script to ${scriptPath}: ${(err as Error).message}`);
        process.exit(1);
      }

      const rcContent = fs.existsSync(rcPath) ? fs.readFileSync(rcPath, 'utf8') : '';
      const sourceLine = `\n# AW3 CLI completion\nsource "${scriptPath}"\n`;

      if (!rcContent.includes(scriptPath)) {
        try {
          fs.appendFileSync(rcPath, sourceLine);
        } catch (err) {
          console.error(`Failed to update ${rcPath}: ${(err as Error).message}`);
          process.exit(1);
        }
        console.log(`Installed bash completion to ${scriptPath}`);
        console.log(`Added source line to ${rcPath}`);
        console.log('\nRun: source ~/.bashrc   (or open a new terminal)');
      } else {
        console.log(`Bash completion already installed in ${rcPath}`);
        console.log(`Refreshed script at ${scriptPath}`);
      }
      break;
    }

    case 'zsh': {
      const scriptPath = path.join(homeDir, '.aw3-completion.zsh');
      const rcPath = path.join(homeDir, '.zshrc');
      const script = generateZshCompletion();

      try {
        fs.writeFileSync(scriptPath, script, { mode: 0o644 });
      } catch (err) {
        console.error(`Failed to write completion script to ${scriptPath}: ${(err as Error).message}`);
        process.exit(1);
      }

      const rcContent = fs.existsSync(rcPath) ? fs.readFileSync(rcPath, 'utf8') : '';
      const sourceLine = `\n# AW3 CLI completion\nsource "${scriptPath}"\n`;

      if (!rcContent.includes(scriptPath)) {
        try {
          fs.appendFileSync(rcPath, sourceLine);
        } catch (err) {
          console.error(`Failed to update ${rcPath}: ${(err as Error).message}`);
          process.exit(1);
        }
        console.log(`Installed zsh completion to ${scriptPath}`);
        console.log(`Added source line to ${rcPath}`);
        console.log('\nRun: source ~/.zshrc   (or open a new terminal)');
      } else {
        console.log(`Zsh completion already installed in ${rcPath}`);
        console.log(`Refreshed script at ${scriptPath}`);
      }
      break;
    }

    case 'fish': {
      const fishDir = path.join(homeDir, '.config', 'fish', 'completions');
      const scriptPath = path.join(fishDir, 'aw3.fish');
      const script = generateFishCompletion();

      try {
        fs.mkdirSync(fishDir, { recursive: true });
        fs.writeFileSync(scriptPath, script, { mode: 0o644 });
      } catch (err) {
        console.error(`Failed to install fish completion to ${scriptPath}: ${(err as Error).message}`);
        process.exit(1);
      }

      console.log(`Installed fish completion to ${scriptPath}`);
      console.log('Completions will be available in new fish sessions.');
      break;
    }

    default:
      console.error(`Unsupported shell: ${shell}`);
      console.error('Supported shells: bash, zsh, fish');
      process.exit(1);
  }
}
