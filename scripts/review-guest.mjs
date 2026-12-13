import { statSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { gameInfo } from '../src/app/catalog-data.ts';
import { gamePath } from '../src/app/routes.ts';
import { fixture, fixtureNames } from '../src/games/point-and-click-adventure/review.ts';
import { interaction } from '../src/games/point-and-click-adventure/interaction.ts';
import { owns, roomTargets } from '../src/games/point-and-click-adventure/game.ts';
import { arcadeArt, validateArtwork } from '../src/games/point-and-click-adventure/art.ts';
import { deluxeArt } from '../src/games/point-and-click-adventure/deluxe.ts';

const game = gameInfo.find(entry => entry.id === 'guest');
const string = { type: 'string' }, flag = { type: 'boolean' };
const { positionals: [name], values: { target, item, capture, geometry, deluxe, steps, until } } = parseArgs({
  allowPositionals: true, options: { target: string, item: string, capture: string, steps: string, until: string, geometry: flag, deluxe: flag },
});
const route = id => `${gamePath(game)}?adventureReview=${id}${geometry ? '&adventureDebug=pivots' : ''}`;
if (!name) {
  const bytes = art => Object.values(art.artwork).reduce((sum, url) => sum + statSync(new URL(url)).size, 0);
  const registration = art => {
    const sizes = Object.fromEntries(Object.entries(art.dimensions).map(([id, [width, height]]) => [id, { width, height }]));
    const errors = validateArtwork(art, sizes);
    if (errors.length) throw new Error(`${art.mode}: ${errors.join(', ')}`);
    // Small baseline overhangs retain the authored walk bob after alpha trimming.
    return Object.entries(art.castFrames).filter(([, f]) =>
      f.anchorX < 0 || f.anchorX > f.w || f.foot < 0 || f.foot > f.h + 2).map(([role]) => role);
  };
  console.log(JSON.stringify({
    inspectAnchors: { arcade: registration(arcadeArt), deluxe: registration(deluxeArt) },
    game: game.title, guide: `docs/games/${game.source}/README.md`,
    tests: `tests/unit/games/${game.source}/*.test.mjs`,
    exporters: ['pack.mjs', 'deluxe/pack.mjs', 'pack-actions.mjs'].map(file => `src/games/${game.source}/art/${file}`),
    bytes: { arcade: bytes(arcadeArt), deluxe: bytes(deluxeArt) },
    fixtures: fixtureNames.map(id => ({ id, route: route(id), targets: roomTargets(fixture(id)) })),
  }, null, 2));
} else {
  if (steps !== undefined && until) throw new Error('Choose --steps or --until.');
  const run = fixture(name);
  if (target && !roomTargets(run).includes(target)) throw new Error('Choose a visible fixture target.');
  if (item && (!target || !owns(run, item))) throw new Error('Item use requires an owned item and a target.');
  if (capture && !capture.endsWith('.png')) throw new Error('Use a temporary .png path for a review capture.');
  const command = target && interaction(run, target, item).command;
  const { chromium } = await import('@playwright/test');
  const { createServer } = await import('vite');
  const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
  let browser;
  try {
    await server.listen();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(new URL(route(name), server.resolvedUrls.local[0]).href);
    if (deluxe) {
      await page.locator('.menu-theme-choice[data-value="deluxe"]').click();
      await page.locator('.adventure-game[data-theme="deluxe"]').waitFor();
    }
    await page.getByRole('button', { name: 'Review fixture' }).click();
    const result = await page.evaluate(({ command, steps, until }) => {
      const review = window.__guestReview;
      review.reset();
      if (command) review.dispatch(command);
      if (steps !== undefined) return { state: review.step(Number(steps)) };
      return review.stepUntil(until ?? 'arrival');
    }, { command, steps, until });
    console.log(JSON.stringify(result, null, 2));
    if (result.reached === false) process.exitCode = 1;
    if (capture) await page.screenshot({ path: capture });
  } finally {
    await browser?.close();
    await server.close();
  }
}
