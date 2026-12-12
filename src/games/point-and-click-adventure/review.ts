import type { CastRole } from './art.ts';
import { floorBounds, getTarget, rooms, type Point } from './content.ts';
import { createRun, entranceLanding, introduce, roomTargets, topics, type Command, type Run } from './game.ts';
import { WORLD } from './presentation.ts';
import { interaction } from './interaction.ts';
import { encode, restore, snapshot } from './save.ts';

export const fixtureNames = ['evelyn', 'kitchen', 'gallery', 'bell'] as const;

export function fixture(name: string): Run {
  const run = createRun();
  introduce(run);
  if (name !== 'evelyn') {
    run.inventory.brush = run.inventory.poker = 'consumed';
    run.inventory.longBrush = 'inventory';
  }
  switch (name) {
    case 'evelyn': break;
    case 'kitchen':
      run.room = 'kitchen';
      break;
    case 'gallery':
      run.room = 'gallery';
      run.facts.push('tubeOpen', 'mechanism', 'disabled');
      break;
    case 'bell':
      run.room = 'bell';
      run.inventory.cabinetKey = run.inventory.windingKey = 'inventory';
      run.facts.push('tubeOpen', 'mechanism', 'vent', 'cabinetOpen', 'music', 'photoLit', 'testimony', 'record',
        'fraud', 'guardians', 'confronted', 'voice', 'chain', 'ward', 'mirror');
      break;
    default: throw new Error(`Unknown adventure fixture. Choose ${fixtureNames.join(', ')}.`);
  }
  run.actor = { ...rooms[run.room].entry };
  const checked = restore(snapshot(run));
  if (!checked) throw new Error(`Invalid adventure fixture: ${name}`);
  return checked;
}

interface Session {
  root: HTMLElement;
  signal: AbortSignal;
  playing(): boolean;
  run(): Run;
  role(): CastRole | undefined;
  reset(run: Run): void;
  resetClock(): void;
  send(command: Command): void;
  advance(steps: number): void;
}

type Milestone = 'arrival' | 'dialogue' | 'idle';
const maxSteps = 360;

export function createReview(name: string, session: Session) {
  const initial = fixture(name);
  let frozen = false;
  function state() {
    const run = session.run();
    const targets = roomTargets(run).map(id => {
      const { at, x, y, w, h, destination } = getTarget(id);
      const button = session.root.querySelector<HTMLButtonElement>(`[data-focus="target-${id}"]`);
      const box = button?.getBoundingClientRect();
      return { id, at, bounds: { x, y, w, h }, landing: destination && entranceLanding(id),
        label: button?.ariaLabel ?? interaction(run, id).label,
        hitBox: box?.width ? { x: box.x, y: box.y, w: box.width, h: box.height } : undefined };
    });
    const { room, actor, facing, pending, facts, inventory, lantern, conversation, dialogue, message, status } = run;
    return structuredClone({ name, frozen, screen: session.root.dataset.screen, theme: session.root.dataset.theme,
      room, actor, facing, pose: session.role(), pending, facts, inventory, lantern, conversation,
      dialogue: dialogue?.lines[dialogue.index], topics: conversation && !dialogue ? topics(run, conversation).map(t => t.id) : [],
      message, status, targets });
  }
  function hold() {
    if (session.signal.aborted || !session.playing()) throw new Error('Start or resume the review case first.');
    frozen = true;
    session.resetClock();
  }
  function step(count = 1) {
    hold();
    if (!Number.isInteger(count) || count < 1 || count > maxSteps) throw new RangeError(`Step count must be 1–${maxSteps}.`);
    for (let i = 0; i < count && session.playing(); i++) session.advance(1);
    return state();
  }
  function stepUntil(goal: Milestone) {
    hold();
    const reached = () => {
      const run = session.run();
      switch (goal) {
        case 'arrival': return !run.pending;
        case 'dialogue': return !!run.dialogue || !!run.conversation;
        case 'idle': return !run.pending && !run.dialogue && !run.conversation && session.role() === 'idle';
        default: throw new Error('Expected arrival, dialogue or idle.');
      }
    };
    let steps = 0;
    while (!reached() && session.playing() && steps < maxSteps) {
      if (!session.run().pending && (goal !== 'idle' || session.run().dialogue || session.run().conversation)) break;
      session.advance(1);
      steps++;
    }
    return { reached: reached(), steps, state: state() };
  }
  const bridge = {
    state, step, stepUntil,
    pause() { hold(); return state(); },
    play() { hold(); frozen = false; return state(); },
    reset() { hold(); session.reset(structuredClone(initial)); return state(); },
    dispatch(command: Command) { hold(); session.send(structuredClone(command)); session.advance(0); return state(); },
  };
  const scope = window as Window & { __guestReview?: typeof bridge };
  scope.__guestReview = bridge;
  session.signal.addEventListener('abort', () => {
    if (scope.__guestReview === bridge) delete scope.__guestReview;
  }, { once: true });
  let raw = encode(snapshot(initial), null);
  return {
    storage: { getItem: () => raw, setItem: (_key: string, value: string) => { raw = value; } },
    get frozen() { return frozen; },
    resumeClock() { frozen = false; },
  };
}

export function geometry(root: HTMLElement, pivots: boolean) {
  // CSS outlines show the real padded controls independently of the Canvas boxes.
  const style = document.createElement('style');
  style.textContent = '.adventure-game button.adventure-hotspot { outline: 1px dashed #ff94ef !important }';
  root.append(style);
  return (c: CanvasRenderingContext2D, run: Run, role: CastRole) => {
    function mark(p: Point, color: string, radius = 4) {
      c.fillStyle = color; c.beginPath(); c.arc(p.x, p.y, radius, 0, Math.PI * 2); c.fill();
    }
    c.save();
    c.lineWidth = 1.5;
    const floor = rooms[run.room].floor;
    c.beginPath(); c.rect(floorBounds.x, floorBounds.y, floorBounds.w, floorBounds.h);
    for (const f of floor) c.rect(f.x, f.y, f.w, f.h);
    c.fillStyle = '#ff553c55'; c.fill('evenodd');
    c.strokeStyle = '#59ffb4';
    for (const f of floor) c.strokeRect(f.x, f.y, f.w, f.h);
    c.font = 'bold 13px monospace';
    for (const id of roomTargets(run)) {
      const t = getTarget(id);
      c.strokeStyle = '#67dcff'; c.strokeRect(t.x, t.y, t.w, t.h);
      const width = c.measureText(id).width + 6, left = Math.min(t.x, WORLD.width - width);
      c.fillStyle = '#06111bde'; c.fillRect(left, t.y - 16, width, 16);
      c.fillStyle = '#fff'; c.fillText(id, left + 3, t.y - 4);
      mark(t.at, '#ffe468');
      if (t.destination) mark(entranceLanding(id).point, '#ff9443');
      if (pivots && (t.kind === 'person' || t.kind === 'ghost')) mark({ x: t.x + t.w / 2, y: t.y + t.h }, '#fff');
    }
    if (run.pending) {
      c.beginPath(); c.moveTo(run.actor.x, run.actor.y);
      for (const p of run.pending.path) c.lineTo(p.x, p.y);
      c.strokeStyle = '#fff'; c.stroke();
    }
    mark(run.actor, '#fff', 5);
    if (pivots) {
      const left = Math.min(run.actor.x + 6, WORLD.width - c.measureText(role).width - 6);
      c.fillStyle = '#06111bde'; c.fillRect(left, run.actor.y + 6, c.measureText(role).width + 6, 16);
      c.fillStyle = '#fff'; c.fillText(role, left + 3, run.actor.y + 18);
    }
    c.restore();
  };
}
