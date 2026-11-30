import { readFileSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Empty string means the running toolchain matches the declaration. */
export function toolchainFailure({ nodeVersion, declared, packageManager, userAgent = '' }) {
  const required = declared.trim().split('.')[0];
  const running = String(nodeVersion).split('.')[0];
  if (!required) return `Arcade Lab requires the Node major in .node-version. This process is Node ${nodeVersion}.`;
  if (running !== required) return `Arcade Lab requires Node ${required} (.node-version). This process is Node ${nodeVersion}.`;
  const pnpm = /^pnpm\/(\d+\.\d+\.\d+)/.exec(userAgent);
  if (pnpm && packageManager !== `pnpm@${pnpm[1]}`) {
    return `Arcade Lab requires ${packageManager}. This process is pnpm ${pnpm[1]}.`;
  }
  return '';
}

function run() {
  const root = new URL('../', import.meta.url);
  const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
  const failure = toolchainFailure({
    nodeVersion: process.versions.node,
    declared: readFileSync(new URL('.node-version', root), 'utf8'),
    packageManager: pkg.packageManager,
    userAgent: process.env.npm_config_user_agent ?? '',
  });
  if (failure) {
    console.error(failure);
    process.exit(1);
  }
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(realpathSync(entry)).href) run();
