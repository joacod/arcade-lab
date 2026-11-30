import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function typescriptFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) typescriptFiles(path, out);
    else if (name.endsWith('.ts')) out.push(path);
  }
  return out;
}

test('live canvas frames use standard smoothing, as docs/deluxe.md requires', () => {
  const live = /(?:^|[^\w.])(?:c|ctx)\.imageSmoothingQuality\s*=\s*['"]high['"]/;
  const offenders = typescriptFiles('src/games').filter(file => live.test(readFileSync(file, 'utf8')));
  assert.deepEqual(offenders, []);
});
