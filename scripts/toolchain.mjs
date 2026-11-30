import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const declared = readFileSync(new URL('.node-version', root), 'utf8').trim();
const required = declared.split('.')[0];
const running = process.versions.node.split('.')[0];
if (running !== required) {
  console.error(`Arcade Lab requires Node ${required} (.node-version). This process is Node ${process.versions.node}.`);
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
const pnpm = /^pnpm\/(\d+\.\d+\.\d+)/.exec(process.env.npm_config_user_agent ?? '');
if (pnpm && pkg.packageManager !== `pnpm@${pnpm[1]}`) {
  console.error(`Arcade Lab requires ${pkg.packageManager}. This process is pnpm ${pnpm[1]}.`);
  process.exit(1);
}
