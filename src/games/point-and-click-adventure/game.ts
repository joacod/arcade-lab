import { actions, type ActionKind, type ActiveAction } from './actions.ts';
import { entranceLanding, rooms, type RoomId, type Point } from './layout.ts';
import { startingItems, targetIds, getTarget, items, itemIds, deductions, evidence, scenes, sceneResults, whisperCoda, type TargetId, type ItemId, type Fact, type Line, type SceneId, type DeductionId, type EvidenceId } from './content.ts';
import { beginEntry, finishEntry, retainInvitation, type JournalEntry } from './journal.ts';
import { topics, speakers, greetingKey, returnToAvailableTopics } from './conversation.ts';
export { topics } from './conversation.ts';
import { approach, targetState } from './interaction.ts';
import { project, route } from './navigation.ts';
export type Cue = 'discovery' | 'ghost' | 'mechanism' | 'seal' | 'music' | 'bell' | typeof actions[ActionKind]['cue'];
export type TargetCommand = { kind: 'target'; target: TargetId; verb: 'inspect' | 'interact' }
  | { kind: 'target'; target: TargetId; verb: 'use'; item: ItemId };
export type Command = TargetCommand | { kind: 'walk'; point: Point } | { kind: 'combine'; first: ItemId; second: ItemId }
  | { kind: 'tool'; item: ItemId } | { kind: 'deduce'; evidence: EvidenceId[] }
  | { kind: 'topic'; id: string } | { kind: 'next' | 'skip' | 'cancel' | 'leave' | 'back' };
export interface Dialogue { lines: Line[]; index: number; scene: SceneId | undefined; response?: string }
export interface Run {
  room: RoomId; actor: Point; facing: number; status: 'active' | 'complete';
  facts: Fact[]; inventory: Record<ItemId, 'inventory' | 'world' | 'consumed'>;
  lantern: { occupant: 'empty' | 'whisper' | 'guest'; phase: 'open' | 'drawn' | 'closed' | 'sealed' };
  action: ActiveAction | undefined;
  gesture: 'reach' | 'lantern' | undefined;
  pending: { path: Point[]; command: TargetCommand | undefined } | undefined;
  dialogue: Dialogue | undefined; conversation: TargetId | undefined;
  asked: string[]; topicPath: string[];
  message: string; messageContext: 'scene' | 'inventory' | 'casebook'; journal: JournalEntry[]; revision: number; saveRevision: number; events: Cue[];
}
export const canSave = (run: Run) => !run.pending && !run.action && !run.dialogue;
export const has = (run: Run, fact: Fact) => run.facts.includes(fact);
export const owns = (run: Run, item: ItemId) => run.inventory[item] === 'inventory';
export function createRun(): Run {
  return { room: 'hall', actor: { ...rooms.hall.entry }, facing: 1, status: 'active', facts: [],
    inventory: Object.fromEntries(itemIds.map(id => [id, startingItems.includes(id) ? 'inventory' : 'world'])) as Run['inventory'],
    lantern: { occupant: 'empty', phase: 'open' }, pending: undefined, action: undefined, gesture: undefined, dialogue: undefined, conversation: undefined,
    asked: [], topicPath: [], message: '', messageContext: 'scene', journal: [], revision: 0, saveRevision: 0, events: [] };
}
/** A received document is retained in full, independently of reading-panel dismissal. */
export function introduce(run: Run) {
  if (retainInvitation(run.journal)) changed(run);
  flag(run, 'introduced');
}
function changed(run: Run) { run.saveRevision++; }
function flag(run: Run, fact: Fact, cue: Cue | undefined = Object.hasOwn(evidence, fact) ? 'discovery' : undefined) {
  if (has(run, fact)) return;
  run.facts.push(fact);
  changed(run);
  if (cue) run.events.push(cue);
}
function take(run: Run, item: ItemId) { if (!owns(run, item)) { run.inventory[item] = 'inventory'; changed(run); run.events.push('mechanism'); } }
function message(run: Run, text: string, context: Run['messageContext'] = 'scene') { run.message = text; run.messageContext = context; }
function remember(run: Run, line: Line) { run.journal.at(-1)!.lines.push({ ...line }); }
function speak(run: Run, speaker: string, text: string) {
  run.message = ''; run.pending = undefined; run.dialogue = { lines: [{ speaker, text }], index: 0, scene: undefined }; beginEntry(run.journal, speaker, run.room, { speaker, text });
}
export function startScene(run: Run, id: SceneId) {
  run.message = ''; run.pending = undefined; run.conversation = undefined; run.topicPath = [];
  const lines: Line[] = scenes[id].map(line => ({ ...line }));
  if (id === 'ending' && has(run, 'released')) lines.push({ ...whisperCoda });
  const { title } = sceneResults[id];
  run.dialogue = { lines, index: 0, scene: id }; beginEntry(run.journal, title, run.room, lines[0]!); run.revision++;
}
function finishScene(run: Run, id: SceneId | undefined) {
  if (!id) return;
  for (const fact of sceneResults[id].facts) flag(run, fact);
  if (sceneResults[id].bell) run.events.push('bell');
  if (id === 'ending') run.status = 'complete';
}
function advance(run: Run, skip = false) {
  const dialog = run.dialogue;
  if (!dialog) return;
  if (!skip && dialog.index + 1 < dialog.lines.length) { dialog.index++; remember(run, dialog.lines[dialog.index]!); }
  else {
    finishEntry(run.journal); run.dialogue = undefined; finishScene(run, dialog.scene);
    if (dialog.response && !run.asked.includes(dialog.response)) run.asked.push(dialog.response);
    returnToAvailableTopics(run); changed(run);
  }
}
export function visible(run: Run, id: TargetId) {
  if (getTarget(id).room !== run.room) return false;
  if (id === 'brush' || id === 'poker') return run.inventory[id] === 'world';
  if (id === 'whisper') return !has(run, 'released') && run.lantern.occupant !== 'whisper';
  if (id === 'guest') return run.lantern.occupant !== 'guest';
  return true;
}
export const roomTargets = (run: Run) => targetIds.filter(id => visible(run, id));
export const wardReady = (run: Run) => has(run, 'chain') && has(run, 'ward') && has(run, 'mirror');
function topic(run: Run, id: string) {
  if (!run.conversation) return;
  const choice = topics(run, run.conversation).find(t => t.id === id);
  if (!choice) return;
  const person = run.conversation, speaker = getTarget(person).name;
  const { key, reply } = choice;
  if (choice.children) run.topicPath.push(id);
  if (run.asked.includes(key)) return;
  const path = [...run.topicPath];
  if ('scene' in reply) startScene(run, reply.scene);
  else {
    if (reply.give) take(run, reply.give);
    if (reply.fact) flag(run, reply.fact);
    speak(run, speakers[person]!.speaker, reply.text);
  }
  run.conversation = person; run.topicPath = path;
  if (run.dialogue) run.dialogue.response = key;
  if (run.dialogue && !run.dialogue.scene) run.journal.at(-1)!.title = `${speaker} · ${choice.label}`;
}
function inspect(run: Run, id: TargetId) {
  if (id === 'portrait') flag(run, 'vent');
  if (id === 'crate') flag(run, 'mark');
  if (id === 'journal') { flag(run, 'record'); message(run, evidence.record.text); }
  else if (id === 'guest' && wardReady(run)) message(run, 'Its borrowed face is coming apart. The ward has weakened it enough for the lantern.');
  else message(run, targetState(run, id).description);
}
function interact(run: Run, id: TargetId) {
  const target = getTarget(id);
  if (target.destination) {
    if (target.destination === 'bell' && !has(run, 'confronted')) { message(run, 'Oswald bars the door.'); return; }
    const from = run.room;
    run.room = target.destination;
    const entrance = targetIds.find(id => getTarget(id).room === run.room && getTarget(id).destination === from);
    const landing = entrance && entranceLanding(getTarget(entrance));
    run.facing = landing?.facing ?? 1;
    run.actor = landing?.point ?? { ...rooms[run.room].entry };
    run.conversation = undefined; changed(run);
    message(run, ''); run.events.push('mechanism'); return;
  }
  const person = speakers[id];
  if (person) {
    run.conversation = id; run.topicPath = [];
    if (!run.asked.includes(greetingKey(id))) {
      speak(run, target.name, person.confronted && has(run, 'confronted') ? person.confronted : person.greeting);
      run.dialogue!.response = greetingKey(id);
    }
    return;
  }
  switch (id) {
    case 'brush': case 'poker': run.gesture = 'reach'; take(run, id); message(run, `${items[id].name} added to your case.`); break;
    case 'cabinet':
      message(run, owns(run, 'cabinetKey') ? 'Locked. The keyhole matches the household key.' : 'Locked. Evelyn has the household key. She may be willing to lend it.');
      break;
    case 'clock':
      if (!has(run, 'tubeOpen')) message(run, 'The lever will not move. Its drive rod is seized inside the soot-choked cleanout high above.');
      else stage(run, has(run, 'mechanism') ? 'disconnect' : 'test');
      break;
    case 'chain': run.gesture = 'reach'; flag(run, 'chain'); run.events.push('mechanism'); message(run, 'The chain is secured to the marked anchor. A restraint, never a weapon.'); break;
    case 'mirror': run.gesture = 'reach'; flag(run, 'mirror'); run.events.push('ghost'); message(run, 'The mirror faces inward. The Guest suddenly looks less like a man and more like an excuse.'); break;
    case 'housing': secure(run); break;
    case 'whisper': message(run, '“A perfectly rational explanation!” it squeaks.'); break;
    case 'guest': message(run, '“I assure you… I assure you…” It cannot answer a fresh question.'); break;
    default: inspect(run, id);
  }
}
function secure(run: Run) {
  if (run.lantern.occupant === 'guest' && run.lantern.phase === 'sealed' && wardReady(run)) startScene(run, 'ending');
  else message(run, 'This housing will secure the Guest’s vessel once it is captured and sealed.');
}
function drawSpirit(run: Run, occupant: 'whisper' | 'guest') {
  if (run.lantern.occupant !== 'empty') { message(run, run.lantern.occupant === 'whisper' ? 'The whisper still occupies the lantern. There is barely room for its opinions.' : 'The Guest already fills the lantern.'); return; }
  if (occupant === 'whisper' && !has(run, 'whisperLit')) { message(run, 'I cannot make out its outline.'); return; }
  if (occupant === 'guest' && !wardReady(run)) { message(run, 'A gust knocks the bellows back. Too strongly anchored.'); run.events.push('ghost'); return; }
  run.lantern = { occupant, phase: 'drawn' }; changed(run); run.events.push('ghost');
  message(run, 'The presence swirls inside the lantern.');
}
function use(run: Run, id: TargetId, item: ItemId) {
  if (!owns(run, item)) return;
  if (item === 'lens') { inspect(run, id); return; }
  if (item === 'lantern') {
    run.gesture = 'lantern';
    if (id === 'whisper' && has(run, 'whisperLit')) { message(run, 'The whisper’s outline is still clear.'); return; }
    if (id === 'photo' && has(run, 'photoLit') || id === 'emptyFrame' && has(run, 'released')) { inspect(run, id); return; }
    if (id === 'whisper') { flag(run, 'whisperLit'); message(run, 'Raking light outlines a tiny, loose spirit.'); run.events.push('ghost'); return; }
    if (id === 'photo') { flag(run, 'photoLit'); message(run, 'Warm impressions gather around the photograph.'); return; }
    if (id === 'emptyFrame' && run.lantern.occupant === 'whisper') {
      if (run.lantern.phase !== 'sealed') { message(run, 'The whisper scatters against the glass. It needs a steady seal to cross the silver lining.'); return; }
      run.lantern = { occupant: 'empty', phase: 'open' }; flag(run, 'released'); changed(run); run.events.push('seal'); message(run, '“Finally, somewhere with a view.” The whisper settles into its portrait.'); return;
    }
    if (id === 'housing') { secure(run); return; }
    if (id === 'portrait') message(run, has(run, 'mechanism')
      ? 'No spectral outline. The reed accounts for the scream.'
      : 'No spectral outline in this painting. The scream may have a more ordinary explanation.');
    else message(run, 'The lantern reveals no new impression here.');
    return;
  }
  if (item === 'bellows') {
    run.gesture = 'lantern';
    if (id === 'whisper' || id === 'guest') drawSpirit(run, id);
    else message(run, id === 'oswald' ? '“I am a knight, sir. Not a draft.” Anchored spirits cannot simply be drawn in.' : 'Ordinary air.');
    return;
  }
  if (id === 'tube' && ['longBrush', 'brush', 'poker'].includes(item)) {
    if (has(run, 'tubeOpen')) inspect(run, id);
    else if (item === 'longBrush') stage(run, 'sweep');
    else message(run, item === 'brush' ? 'The short brush cannot reach the high grille. Its threaded head could fit something longer.' : 'The poker reaches the high latch, but cannot sweep the packed soot from the grille. Its threaded end might help.');
    return;
  }
  if ((item === 'cabinetKey' && id === 'cabinet' && has(run, 'cabinetOpen'))
    || (item === 'windingKey' && id === 'musicBox' && has(run, 'music'))
    || (item === 'chalk' && id === 'ward' && has(run, 'ward'))) { inspect(run, id); return; }
  if (item === 'cabinetKey' && id === 'cabinet') { run.gesture = 'reach'; flag(run, 'cabinetOpen'); take(run, 'windingKey'); message(run, 'The cabinet opens. You take the music-box winding key.'); return; }
  if (item === 'windingKey' && id === 'musicBox') { run.gesture = 'reach'; flag(run, 'music'); run.events.push('music'); message(run, 'The familiar tune plays. Brindle steadies.'); return; }
  if (item === 'chalk' && id === 'ward') { run.gesture = 'reach'; flag(run, 'ward'); message(run, 'You complete the chalk boundary. The circle holds.'); run.events.push('seal'); return; }
  if (item === 'fork') { tool(run, item); return; }
  message(run, `${items[item].name} does not help with ${targetState(run, id).name.toLowerCase()}.`);
}
function tool(run: Run, item: ItemId) {
  if (!owns(run, item)) return;
  if (item === 'lantern' || item === 'fork') run.gesture = 'lantern';
  if (item === 'lantern') {
    if (run.lantern.phase === 'drawn') { run.lantern.phase = 'closed'; changed(run); message(run, 'Shutter closed.'); }
    else message(run, run.lantern.phase === 'closed' ? 'The shutter is closed.' : run.lantern.phase === 'sealed' ? 'Already sealed.' : 'The lantern is empty.');
  } else if (item === 'fork') {
    if (run.lantern.phase === 'closed') { run.lantern.phase = 'sealed'; changed(run); if (run.lantern.occupant === 'whisper') flag(run, 'tutorial'); run.events.push('seal'); message(run, run.lantern.occupant === 'guest' ? 'The Guest is sealed.' : 'The whisper is sealed.'); }
    else if (run.lantern.phase === 'drawn') { run.lantern = { occupant: 'empty', phase: 'open' }; changed(run); message(run, 'The presence escapes through the open shutter.'); }
    else message(run, 'A clear note. There is no unsealed presence behind a closed shutter.');
  } else message(run, items[item].description);
}
function stage(run: Run, kind: ActionKind) {
  run.action = { kind, elapsed: 0, committed: false };
}
function execute(run: Run, command: TargetCommand) {
  if (!visible(run, command.target)) return;
  const target = getTarget(command.target), facing = Math.sign(target.faceX - run.actor.x);
  if (facing) run.facing = facing;
  if (command.verb === 'use') use(run, command.target, command.item);
  else if (command.verb === 'inspect' || targetState(run, command.target).verb === 'inspect') inspect(run, command.target);
  else interact(run, command.target);
}
export function dispatch(run: Run, command: Command) {
  if (run.status !== 'active') return;
  run.revision++;
  if (command.kind === 'next' || command.kind === 'skip') { advance(run, command.kind === 'skip'); return; }
  if (run.dialogue) return;
  if (command.kind === 'back') { run.topicPath.pop(); returnToAvailableTopics(run); return; }
  if (command.kind === 'leave') { run.conversation = undefined; run.topicPath = []; run.message = ''; return; }
  if (command.kind === 'topic') { topic(run, command.id); return; }
  if (command.kind === 'target' && (!visible(run, command.target) || command.verb === 'use' && !owns(run, command.item))) return;
  // Replacement cancels wind-up or shortens recovery. Contact effects are durable.
  run.action = undefined;
  run.gesture = undefined;
  if (command.kind === 'cancel') { run.pending = undefined; run.conversation = undefined; run.topicPath = []; message(run, ''); return; }
  if (command.kind === 'deduce') {
    run.pending = undefined;
    const conclusion = (Object.keys(deductions) as DeductionId[]).find(id => {
      const required = deductions[id].requires;
      return command.evidence.length === required.length && required.every(clue => command.evidence.includes(clue) && has(run, clue));
    });
    if (conclusion) { flag(run, conclusion); run.events.push('discovery'); message(run, `Conclusion supported: ${deductions[conclusion].name}.`, 'casebook'); }
    else message(run, 'These clues do not establish a connection.', 'casebook');
    return;
  }
  if (command.kind === 'combine') {
    run.pending = undefined;
    if (!owns(run, command.first) || !owns(run, command.second)) return;
    if ([command.first, command.second].includes('brush') && [command.first, command.second].includes('poker')) {
      run.inventory.brush = 'consumed'; run.inventory.poker = 'consumed'; take(run, 'longBrush'); message(run, 'You fit the brush to the poker. Considerable reach, absolutely no prestige.', 'inventory');
    } else message(run, 'Those items have no useful connection.', 'inventory');
    return;
  }
  if (command.kind === 'tool') {
    run.pending = undefined;
    tool(run, command.item);
    return;
  }
  run.conversation = undefined; run.topicPath = [];
  if (command.kind === 'target') {
    run.pending = undefined;
    const at = approach(run, command.target);
    const path = route(run.actor, at, rooms[run.room].floor);
    if (!path) { message(run, 'There is no clear approach to that target.'); return; }
    message(run, '');
    if (Math.hypot(run.actor.x - at.x, run.actor.y - at.y) < 1) execute(run, command);
    else run.pending = { path, command };
  } else if (command.kind === 'walk') {
    const destination = project(command.point, rooms[run.room].floor), path = route(run.actor, destination, rooms[run.room].floor);
    run.pending = path ? { path, command: undefined } : undefined;
    message(run, path ? '' : 'That part of the floor is not reachable.');
  }
}
export function stepRun(run: Run, dt: number) {
  if (run.status !== 'active' || !Number.isFinite(dt) || dt <= 0) return;
  const action = run.action;
  if (action) {
    const spec = actions[action.kind];
    action.elapsed = Math.min(spec.duration, action.elapsed + dt);
    if (!action.committed && action.elapsed >= spec.contact) {
      action.committed = true;
      flag(run, spec.fact, spec.cue);
      message(run, spec.message);
      run.revision++;
    }
    if (action.elapsed >= spec.duration) { run.action = undefined; run.revision++; }
    return;
  }
  const pending = run.pending;
  if (!pending || run.dialogue) return;
  let travel = 320 * Math.min(dt, .1);
  while (pending.path.length) {
    const point = pending.path[0]!;
    const dx = point.x - run.actor.x, dy = point.y - run.actor.y, distance = Math.hypot(dx, dy);
    if (dx) run.facing = Math.sign(dx);
    if (distance > travel) {
      run.actor.x += dx / distance * travel; run.actor.y += dy / distance * travel;
      return;
    }
    run.actor = { ...point }; pending.path.shift(); travel -= distance;
  }
  run.pending = undefined; run.revision++;
  if (pending.command) execute(run, pending.command); else message(run, '');
  changed(run);
}
export function takeEvents(run: Run) { return run.events.splice(0); }
