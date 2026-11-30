import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { gameInfo } from '../../../src/app/catalog-data.ts';

const catalog = readFileSync(new URL('../../../src/app/catalog.ts', import.meta.url), 'utf8');

test('each catalog source owns its app, guide, preview, and unit tests', () => {
  for (const game of gameInfo) {
    const source = game.source;
    assert.equal(existsSync(`src/games/${source}/app.ts`), true, source);
    assert.equal(existsSync(`docs/games/${source}/README.md`), true, source);
    assert.equal(existsSync(`docs/games/${source}/preview.webp`), true, source);
    assert.equal(statSync(`tests/unit/games/${source}`).isDirectory(), true, source);
    assert.match(catalog, new RegExp(`games/${source}/app\\.ts`));
  }
});
