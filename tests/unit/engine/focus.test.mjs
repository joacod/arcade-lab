import test from 'node:test';
import assert from 'node:assert/strict';
import { focusLeftPlay } from '../../../src/engine/browser/session.ts';

const node = (contains = () => false) => ({ contains });

test('focus on the playfield or one of its controls stays in play, and the document body suspends', () => {
  const canvas = node();
  const surface = node(active => active === surface || active === canvas);
  const fire = node(active => active === fire);
  const body = node();
  const playable = [surface, fire];
  assert.equal(focusLeftPlay(surface, playable), false);
  assert.equal(focusLeftPlay(canvas, playable), false);
  assert.equal(focusLeftPlay(fire, playable), false);
  assert.equal(focusLeftPlay(body, playable), true);
  assert.equal(focusLeftPlay(null, playable), true);
});
