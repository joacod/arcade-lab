import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { toolchainFailure } from '../../../scripts/toolchain.mjs';

const pkg = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'));
const declared = readFileSync(new URL('../../../.node-version', import.meta.url), 'utf8');

test('the toolchain rejects a different Node or pnpm, and accepts the declared pair', () => {
  const node = toolchainFailure({ nodeVersion: '22.23.4', declared, packageManager: pkg.packageManager, userAgent: '' });
  assert.match(node, /requires Node 26 \(\.node-version\)/);
  assert.match(node, /Node 22\.23\.4/);
  assert.equal(toolchainFailure({ nodeVersion: '26.13.1', declared: '26\n', packageManager: pkg.packageManager, userAgent: '' }), '');
  const pnpm = toolchainFailure({
    nodeVersion: '26.13.1', declared, packageManager: pkg.packageManager, userAgent: 'pnpm/9.0.0 npm/? node/v26.13.1',
  });
  assert.match(pnpm, new RegExp(`requires ${pkg.packageManager.replaceAll('.', '\\.')}`));
  assert.match(pnpm, /pnpm 9\.0\.0/);
  assert.match(pkg.packageManager, /^pnpm@\d+\.\d+\.\d+$/);
  const pinned = pkg.packageManager.slice('pnpm@'.length);
  assert.equal(toolchainFailure({
    nodeVersion: '26.13.1', declared, packageManager: pkg.packageManager, userAgent: `pnpm/${pinned} npm/? node/v26.13.1`,
  }), '');
});

test('declared Node and pnpm versions are pinned, and this process passes the command', () => {
  assert.match(declared.trim(), /^\d+$/);
  assert.match(pkg.packageManager, /^pnpm@\d+\.\d+\.\d+$/);
  for (const name of ['preinstall', 'predev', 'prebuild', 'prepreview', 'precheck', 'precheck:browser']) {
    assert.equal(pkg.scripts[name], 'node scripts/toolchain.mjs');
  }
  const script = fileURLToPath(new URL('../../../scripts/toolchain.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});
