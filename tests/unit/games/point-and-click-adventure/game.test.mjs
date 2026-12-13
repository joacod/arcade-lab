import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, introduce, topics, dispatch, startScene, stepRun, has, visible } from '../../../../src/games/point-and-click-adventure/game.ts';
import { actions } from '../../../../src/games/point-and-click-adventure/actions.ts';
import { rooms } from '../../../../src/games/point-and-click-adventure/layout.ts';
import { getTarget, targets, invitation } from '../../../../src/games/point-and-click-adventure/content.ts';
import { route, inside, project } from '../../../../src/games/point-and-click-adventure/navigation.ts';
import { snapshot, restore, encode, readEnvelope } from '../../../../src/games/point-and-click-adventure/save.ts';
import { createSaveStore } from '../../../../src/games/point-and-click-adventure/storage.ts';
import { approach, interaction } from '../../../../src/games/point-and-click-adventure/interaction.ts';
import { earlierAnswers } from '../../../../src/games/point-and-click-adventure/conversation.ts';
import { matchesEntry } from '../../../../src/games/point-and-click-adventure/journal.ts';
import { contentErrors } from '../../../../src/games/point-and-click-adventure/content-validation.ts';
function at(run, target, verb = 'interact', item) {
  const t = getTarget(target); run.room = t.room; run.actor = { ...approach(run, target) };
  dispatch(run, { kind: 'target', target, verb, ...(item ? { item } : {}) });
  if (run.action) stepRun(run, actions[run.action.kind].duration);
}
function investigated() {
  const run = createRun();
  run.inventory.brush = run.inventory.poker = 'consumed'; run.inventory.longBrush = run.inventory.cabinetKey = run.inventory.windingKey = 'inventory';
  run.facts = ['introduced', 'vent', 'tubeOpen', 'mechanism', 'cabinetOpen', 'music', 'photoLit', 'testimony', 'record', 'fraud', 'guardians']; return run;
}
test('navigation uses connected floor portals and rejects unreachable regions', () => {
  const floors = [{ x: 0, y: 0, w: 100, h: 30 }, { x: 70, y: 20, w: 30, h: 100 }];
  const start = { x: 5, y: 15 }, end = { x: 85, y: 110 }, path = route(start, end, floors);
  assert.ok(path.length > 1); let previous = start;
  for (const next of path) {
    for (const t of [0, .25, .5, .75, 1]) assert.ok(floors.some(f => inside({ x: previous.x + (next.x - previous.x) * t, y: previous.y + (next.y - previous.y) * t }, f)));
    previous = next;
  }
  const diagonal = [{ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 10, w: 10, h: 10 }];
  assert.equal(route({ x: 5, y: 5 }, { x: 15, y: 15 }, diagonal), undefined);
  const nearby = { x: 215, y: 435 };
  assert.deepEqual(route({ x: 210, y: 435 }, nearby, rooms.kitchen.floor), [nearby]);
  assert.equal(route(start, { x: 250, y: 20 }, [...floors, { x: 200, y: 0, w: 100, h: 100 }]), undefined);
});
test('furniture blocks floor clicks and travel while older saved cases recover a clear position', () => {
  for (const [room, tabletop] of [['library', { x: 400, y: 415 }], ['kitchen', { x: 285, y: 405 }]]) {
    const floor = rooms[room].floor;
    assert.equal(floor.some(cell => inside(tabletop, cell)), false);
    const end = project(tabletop, floor);
    assert.ok(floor.some(cell => inside(end, cell)));
    assert.equal(floor.some(cell => inside({ x: tabletop.x, y: 370 }, cell)), false);
    let previous = { x: 110, y: 405 };
    const path = route(previous, { x: 650, y: 405 }, floor);
    assert.ok(path.length > 1);
    for (const next of path) {
      for (const t of [0, .25, .5, .75, 1]) assert.ok(floor.some(cell => inside({ x: previous.x + (next.x - previous.x) * t, y: previous.y + (next.y - previous.y) * t }, cell)));
      previous = next;
    }
    const run = createRun(); run.room = room; run.actor = tabletop;
    const loaded = restore(snapshot(run));
    assert.deepEqual(loaded.actor, end); assert.deepEqual(loaded.inventory, run.inventory);
  }
});
test('replacing and cancelling an approach cannot execute its stale pickup', () => {
  const run = createRun(); run.room = 'kitchen'; run.actor = { x: 50, y: 500 };
  dispatch(run, { kind: 'target', target: 'brush', verb: 'interact' });
  dispatch(run, { kind: 'tool', item: 'lens' }); stepRun(run, .1);
  assert.equal(run.pending, undefined); assert.equal(run.inventory.brush, 'world');
  dispatch(run, { kind: 'target', target: 'poker', verb: 'interact' }); dispatch(run, { kind: 'cancel' }); stepRun(run, .1);
  assert.equal(run.inventory.poker, 'world');
  at(run, 'brush'); assert.equal(run.inventory.brush, 'inventory'); assert.equal(visible(run, 'brush'), false);
});
test('nearby actions execute immediately and room travel arrives beside the reciprocal doorway', () => {
  const run = createRun(); run.room = 'gallery'; run.actor = { ...getTarget('portrait').at };
  dispatch(run, interaction(run, 'portrait').command);
  assert.equal(has(run, 'vent'), true); assert.equal(run.pending, undefined);
  for (const [exit, entrance, facing] of [['galleryHall', 'hallGallery', -1], ['hallLibrary', 'libraryHall', 1], ['libraryKitchen', 'kitchenLibrary', 1]]) {
    at(run, exit);
    const door = getTarget(entrance);
    assert.equal(run.room, door.room); assert.equal(run.facing, facing);
    assert.equal(run.actor.y, door.at.y);
    assert.ok((run.actor.x - door.at.x) * facing > 0);
    assert.ok(rooms[run.room].floor.some(floor => inside(run.actor, floor)));
  }
});
test('walking retains its travel budget across route waypoints', () => {
  const run = createRun();
  run.actor = { x: 100, y: 405 };
  run.pending = { path: [{ x: 101, y: 405 }, { x: 200, y: 405 }], command: undefined };
  const split = structuredClone(run);
  stepRun(run, 1 / 30); stepRun(split, 1 / 60); stepRun(split, 1 / 60);
  assert.ok(Math.hypot(run.actor.x - split.actor.x, run.actor.y - split.actor.y) < 1e-9);
  assert.ok(run.actor.x > 101);
});
test('inventory recipes are atomic and wrong uses preserve essential tools', () => {
  const run = createRun(); run.inventory.brush = run.inventory.poker = 'inventory';
  run.room = 'kitchen';
  dispatch(run, interaction(run, 'tube', 'longBrush').command);
  assert.equal(run.pending, undefined);
  at(run, 'clock'); assert.equal(has(run, 'mechanism'), false); assert.equal(has(run, 'disabled'), false);
  at(run, 'tube', 'use', 'brush'); assert.equal(has(run, 'tubeOpen'), false);
  at(run, 'tube', 'use', 'poker'); assert.equal(has(run, 'tubeOpen'), false);
  dispatch(run, { kind: 'combine', first: 'brush', second: 'lens' }); assert.equal(run.inventory.brush, 'inventory');
  assert.equal(run.messageContext, 'inventory');
  dispatch(run, { kind: 'combine', first: 'poker', second: 'brush' });
  assert.deepEqual([run.inventory.brush, run.inventory.poker, run.inventory.longBrush], ['consumed', 'consumed', 'inventory']);
  assert.equal(run.messageContext, 'inventory');
  at(run, 'tube', 'use', 'longBrush'); assert.equal(has(run, 'tubeOpen'), true);
  at(run, 'tube'); assert.equal(has(run, 'mechanism'), false);
  at(run, 'clock'); assert.equal(has(run, 'mechanism'), true); assert.equal(run.facing, -1); assert.ok(restore(snapshot(run)));
  at(run, 'clock'); assert.equal(has(run, 'disabled'), true);
  at(run, 'clock'); assert.equal(has(run, 'mechanism'), true); assert.equal(has(run, 'disabled'), true);
});
test('deductions require discovered supporting evidence and both threads gate confrontation', () => {
  const run = createRun();
  dispatch(run, { kind: 'deduce', evidence: ['vent', 'mechanism'] }); assert.equal(has(run, 'fraud'), false);
  run.facts.push('vent', 'mechanism', 'mark');
  dispatch(run, { kind: 'deduce', evidence: ['vent', 'mechanism', 'mark'] }); assert.equal(has(run, 'fraud'), false);
  dispatch(run, { kind: 'deduce', evidence: ['vent'] }); assert.equal(has(run, 'fraud'), false);
  dispatch(run, { kind: 'deduce', evidence: ['vent', 'mechanism'] }); assert.equal(has(run, 'fraud'), true);
  run.conversation = 'vale'; dispatch(run, { kind: 'topic', id: 'confront' }); assert.equal(run.dialogue, undefined);
  at(run, 'bellDoor'); assert.equal(run.room, 'gallery');
});
test('skipping a story scene commits the same durable result as reading it', () => {
  for (const scene of ['testimony', 'confrontation', 'ending']) {
    const read = investigated(), skip = investigated();
    for (const run of [read, skip]) { run.facts.push('confronted', 'chain', 'ward', 'mirror'); run.lantern = { occupant: 'guest', phase: 'sealed' }; startScene(run, scene); }
    const lines = structuredClone(read.dialogue.lines);
    dispatch(skip, { kind: 'skip' });
    while (read.dialogue) dispatch(read, { kind: 'next' });
    assert.deepEqual(skip.journal[0].lines, [lines[0]]);
    assert.deepEqual(read.journal[0].lines, lines);
    assert.deepEqual(skip.facts, read.facts); assert.equal(skip.status, read.status);
    assert.ok(restore(snapshot(skip))); assert.ok(restore(snapshot(read)));
  }
});
test('containment mistakes release a recoverable spirit and the ending needs a sealed vessel', () => {
  const run = investigated(); run.facts.push('confronted');
  at(run, 'guest', 'use', 'bellows'); assert.equal(run.lantern.occupant, 'empty');
  run.facts.push('chain', 'ward', 'mirror'); at(run, 'guest', 'use', 'bellows');
  assert.equal(visible(run, 'guest'), false);
  dispatch(run, { kind: 'tool', item: 'fork' }); assert.equal(visible(run, 'guest'), true);
  at(run, 'guest', 'use', 'bellows'); at(run, 'housing'); assert.equal(run.dialogue, undefined);
  dispatch(run, { kind: 'tool', item: 'lantern' }); dispatch(run, { kind: 'tool', item: 'fork' });
  at(run, 'housing'); assert.equal(run.dialogue.scene, 'ending'); dispatch(run, { kind: 'skip' });
  assert.equal(run.status, 'complete'); assert.ok(restore(snapshot(run)));
});
test('save validation rejects inconsistent progress and restores only stable durable state', () => {
  const run = investigated(); const saved = snapshot(run); const restored = restore({ ...saved, action: { kind: 'test' }, pending: { path: [] }, dialogue: { lines: [] }, events: ['bad-cue'], hintLevels: { whisper: 2 } });
  assert.ok(restored); assert.equal(restored.action, undefined); assert.deepEqual(restored.events, []); assert.equal(restored.dialogue, undefined); assert.deepEqual(restored.facts, run.facts); assert.equal(restored.pending, undefined); assert.equal('hintLevels' in restored, false);
  restored.facts.push('voice'); assert.equal(saved.facts.includes('voice'), false);
  const fresh = snapshot(createRun());
  assert.equal(restore({ ...fresh, facts: ['disabled'] }), undefined);
  assert.equal(restore({ ...fresh, asked: ['brindle-memory:ready'] }), undefined);
  assert.equal(restore({ ...fresh, asked: ['confront'] }), undefined);
  const damaged = { ...fresh, asked: ['evelyn-key'] };
  const recovered = readEnvelope(encode(damaged, fresh));
  assert.equal(recovered.current, undefined);
  assert.deepEqual(recovered.previous.inventory, fresh.inventory);
  const clockStopped = snapshot(investigated());
  clockStopped.facts = [...clockStopped.facts, 'disabled'];
  assert.ok(restore(clockStopped));
  for (const mutate of [s => { s.actor.x = NaN; }, s => { s.facts.push('finished'); }, s => { s.inventory.lantern = 'consumed'; }, s => { s.lantern.phase = 'sealed'; }, s => { s.room = 'bell'; }, s => { s.facts = ['guardians']; }]) {
    const bad = structuredClone(saved); mutate(bad); assert.equal(restore(bad), undefined);
  }
  startScene(run, 'confrontation'); assert.throws(() => snapshot(run), /stable/);
  const legacy = { ...saved, transcript: [{ speaker: 'Wren', text: 'An earlier observation.' }] }; delete legacy.journal;
  assert.deepEqual(restore(legacy).journal.find(entry => entry.title === 'Earlier conversations'), { title: 'Earlier conversations', lines: legacy.transcript });
  assert.equal(restore({ ...saved, journal: [{ title: 'Broken', lines: [] }] }), undefined);
  assert.equal(readEnvelope('{'), undefined); assert.equal(readEnvelope(JSON.stringify({ schema: 2 })), undefined);
});
test('atomic save envelope recovers its backup and refuses cross-tab or failed overwrites', () => {
  let raw = null; const reports = [], storage = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
  const store = createSaveStore(storage, text => reports.push(text)); const run = createRun();
  assert.equal(store.write(run), true); introduce(run); assert.equal(store.write(run), true);
  assert.equal(store.available(true), true); assert.deepEqual(store.load(true).facts, []);
  const once = raw; assert.equal(store.write(run), true); assert.equal(raw, once); // Repeated autosaves must retain the distinct backup.
  const invalid = createRun(); invalid.asked = ['evelyn-key'];
  assert.equal(store.write(invalid), false); assert.equal(raw, once);
  const damaged = JSON.parse(raw); damaged.current.actor.x = 'broken'; raw = JSON.stringify(damaged);
  assert.equal(readEnvelope(raw).current, undefined); assert.ok(readEnvelope(raw).previous);
  assert.equal(store.write(run), false); assert.match(reports.at(-1), /different tab/); assert.equal(raw, JSON.stringify(damaged));
  const unavailable = createSaveStore({ getItem: () => null, setItem() { throw new Error('quota'); } }, text => reports.push(text));
  assert.equal(unavailable.write(run), false); assert.match(reports.at(-1), /still playable/);
  assert.ok(readEnvelope(encode(snapshot(run), null)).current);
});

function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
test('content diagnostics name an unreachable authored target before play', () => {
  assert.deepEqual(contentErrors(), []);
  const missing = { ...targets }; delete missing.hallGallery;
  assert.ok(contentErrors(rooms, missing).some(message => message.includes('galleryHall: expected one reciprocal door')));
  const bad = structuredClone(targets); bad.brush.at = { x: -100, y: -100 };
  assert.ok(contentErrors(rooms, bad).some(message => message.includes('brush: approach is unreachable')));
  // The bell housing used to contain the Guest, so the larger target took every click.
  assert.equal(overlaps(targets.guest.hit, targets.housing.hit), false);
  assert.equal(overlaps(targets.guest.hit, targets.mirror.hit), false);
});

// Contextual defaults must advance the puzzle, not merely describe an inert target.
test('examination waits for arrival, respects cancellation and contextual actions progress mechanisms', () => {
  const run = createRun(); run.room = 'gallery';
  const destination = getTarget('portrait').at;
  run.actor = { x: destination.x - 50, y: destination.y };
  dispatch(run, interaction(run, 'portrait').command);
  stepRun(run, .1);
  assert.equal(has(run, 'vent'), false); assert.ok(run.pending);
  assert.equal(run.message, '');
  dispatch(run, { kind: 'cancel' }); stepRun(run, .1);
  assert.equal(has(run, 'vent'), false);
  dispatch(run, interaction(run, 'portrait').command); stepRun(run, .1);
  assert.equal(has(run, 'vent'), true); assert.equal(run.pending, undefined);
  assert.deepEqual(run.actor, destination);
  run.room = 'kitchen'; run.actor = { ...getTarget('tube').at };
  run.inventory.brush = run.inventory.poker = 'consumed'; run.inventory.longBrush = 'inventory';
  run.events = [];
  const sweep = interaction(run, 'tube', 'longBrush').command;
  dispatch(run, sweep); stepRun(run, actions.sweep.contact - .01);
  assert.throws(() => snapshot(run), /stable/);
  dispatch(run, { kind: 'cancel' }); stepRun(run, .1);
  assert.equal(has(run, 'tubeOpen'), false);
  assert.deepEqual(run.events, []);
  dispatch(run, sweep); stepRun(run, actions.sweep.contact - .01);
  stepRun(run, .03); stepRun(run, .03);
  assert.equal(has(run, 'tubeOpen'), true);
  assert.deepEqual(run.events, ['sweep']);
  assert.throws(() => snapshot(run), /stable/);
  dispatch(run, { kind: 'cancel' });
  assert.ok(has(restore(snapshot(run)), 'tubeOpen'));
  assert.match(interaction(run, 'tube').label, /Inspect/);
  assert.match(interaction(run, 'clock').label, /Test mechanism/);
  run.actor = { ...getTarget('clock').at };
  dispatch(run, interaction(run, 'clock').command); stepRun(run, actions.test.duration);
  assert.equal(has(run, 'mechanism'), true);
  assert.match(interaction(run, 'clock').label, /Disconnect clock/);
  run.actor = { ...approach(run, 'clock') };
  dispatch(run, interaction(run, 'clock').command); stepRun(run, actions.disconnect.duration);
  assert.deepEqual(run.events, ['sweep', 'reed', 'disconnect']);
  assert.match(interaction(run, 'clock').label, /Examine stopped clock/);
});

test('stopping the drive first preserves the vent deduction and settled props stay settled', () => {
  const run = createRun();
  run.facts = ['tubeOpen', 'mechanism', 'disabled'];
  at(run, 'portrait', 'inspect');
  assert.match(run.message, /soot/i);
  assert.match(interaction(run, 'portrait', 'lens').label, /silent/i);
  dispatch(run, { kind: 'deduce', evidence: ['vent', 'mechanism'] });
  assert.ok(has(run, 'fraud'));
  run.events = [];
  at(run, 'chain');
  assert.deepEqual(run.events, ['mechanism']);
  assert.equal(interaction(run, 'chain').command.verb, 'inspect');
  at(run, 'chain');
  assert.deepEqual(run.events, ['mechanism']);
});

// Repeated dialogue must not crowd out useful notes; changed answers remain distinct.
test('journal groups topics, keeps changed answers and searches their context', () => {
  const run = createRun(); run.conversation = 'vale';
  dispatch(run, { kind: 'topic', id: 'vale-case' }); dispatch(run, { kind: 'next' });
  const original = structuredClone(run.journal);
  dispatch(run, { kind: 'topic', id: 'vale-case' }); dispatch(run, { kind: 'next' });
  assert.deepEqual(run.journal, original);
  run.facts.push('confronted');
  dispatch(run, { kind: 'topic', id: 'vale-case' }); dispatch(run, { kind: 'next' });
  assert.equal(run.journal.length, 2);
  assert.match(run.journal[0].title, /What exactly did you hire me/);
  assert.equal(matchesEntry(run.journal[0], 'VALE hall knight'), true);
  assert.equal(matchesEntry(run.journal[1], 'knight'), false);
  assert.deepEqual(earlierAnswers(original), ['vale-case']);
  assert.deepEqual(earlierAnswers(run.journal), ['vale-case', 'vale-case:confronted']);
});

// Exhaustion is durable, while a branch remains reachable until every answer is read.
test('conversation branches survive leaving and saving, then retire without repeating their parent', () => {
  let run = createRun(); run.conversation = 'evelyn';
  dispatch(run, { kind: 'topic', id: 'evelyn-family' }); dispatch(run, { kind: 'next' });
  assert.deepEqual(topics(run, 'evelyn').map(t => t.id), ['evelyn-photo', 'evelyn-key']);
  dispatch(run, { kind: 'topic', id: 'evelyn-photo' }); dispatch(run, { kind: 'next' });
  dispatch(run, { kind: 'back' });
  assert.ok(topics(run, 'evelyn').some(t => t.id === 'evelyn-family'));
  dispatch(run, { kind: 'leave' });
  run = restore(snapshot(run)); run.conversation = 'evelyn';
  const count = run.journal.length;
  dispatch(run, { kind: 'topic', id: 'evelyn-family' });
  assert.equal(run.dialogue, undefined); assert.equal(run.journal.length, count);
  assert.deepEqual(topics(run, 'evelyn').map(t => t.id), ['evelyn-key']);
  dispatch(run, { kind: 'topic', id: 'evelyn-key' }); dispatch(run, { kind: 'next' });
  assert.equal(run.inventory.cabinetKey, 'inventory'); assert.deepEqual(run.topicPath, []);
  assert.deepEqual(topics(run, 'evelyn').map(t => t.id), ['evelyn-case']);
  const saved = snapshot(run); assert.deepEqual(restore(saved).asked, run.asked);
  assert.equal(restore({ ...saved, asked: ['nonexistent-topic'] }), undefined);
  delete saved.asked; assert.deepEqual(new Set(restore(saved).asked), new Set(run.asked));
});
test('each character introduces themselves once, then opens questions directly across saves', () => {
  for (const person of ['evelyn', 'vale', 'oswald', 'brindle']) {
    let run = createRun();
    run.facing = -Math.sign(getTarget(person).faceX - getTarget(person).at.x);
    at(run, person);
    assert.equal(run.facing, Math.sign(getTarget(person).faceX - run.actor.x));
    assert.notEqual(run.facing, 0);
    assert.ok(run.dialogue); dispatch(run, { kind: 'next' });
    assert.equal(run.dialogue, undefined); assert.ok(topics(run, person).length);
    dispatch(run, { kind: 'leave' });
    const saved = snapshot(run);
    run = restore({ ...saved, journal: [] }); at(run, person);
    assert.equal(run.conversation, person); assert.equal(run.dialogue, undefined);
    assert.equal(run.journal.length, 0); // Journal retention cannot make a greeting repeat.
    // Existing saves already recorded the greeting, before it had a response key.
    saved.asked = [];
    run = restore(saved); at(run, person);
    assert.equal(run.dialogue, undefined);
  }
});
test('a changed answer reopens a completed question without blocking Brindle’s testimony', () => {
  const run = createRun(); run.conversation = 'brindle';
  dispatch(run, { kind: 'topic', id: 'brindle-memory' }); dispatch(run, { kind: 'next' });
  assert.equal(topics(run, 'brindle').some(t => t.id === 'brindle-memory'), false);
  run.facts.push('music', 'photoLit');
  assert.equal(topics(run, 'brindle').some(t => t.id === 'brindle-memory'), true);
  dispatch(run, { kind: 'topic', id: 'brindle-memory' });
  while (run.dialogue) dispatch(run, { kind: 'next' });
  assert.equal(has(run, 'testimony'), true); assert.equal(run.conversation, 'brindle');
  assert.equal(topics(run, 'brindle').some(t => t.id === 'brindle-memory'), false);
});
test('the complete invitation is retained before dismissing it and repairs older partial introductions', () => {
  const run = createRun(); introduce(run);
  assert.equal(run.dialogue, undefined); assert.equal(has(run, 'introduced'), true);
  assert.deepEqual(restore(snapshot(run)).journal[0].lines, invitation.lines);
  introduce(run); assert.equal(run.journal.length, 1);
  const old = snapshot(run); old.journal = [{ title: 'Arrival at Blackthorn Castle', room: 'hall', lines: [{ speaker: 'Castle', text: 'The carriage leaves.' }] }];
  assert.deepEqual(restore(old).journal[0].lines, invitation.lines);
  assert.equal(restore(old).journal[1].title, 'Arrival at Blackthorn Castle');
  old.journal = [{ ...invitation, lines: invitation.lines.slice(0, 1) }];
  assert.deepEqual(restore(old).journal.map(entry => entry.lines), [invitation.lines]);
});
