import type { Floor, Point } from './layout.ts';

export function carve(bounds: Floor, solids: Floor[], feet: { halfWidth: number; depth: number }): Floor[] {
  let cells = [bounds];
  for (const solid of solids) {
    cells = cells.flatMap(({ x, y, w, h }) => {
      const left = Math.max(x, solid.x - feet.halfWidth), right = Math.min(x + w, solid.x + solid.w + feet.halfWidth);
      const top = Math.max(y, solid.y - feet.depth), bottom = Math.min(y + h, solid.y + solid.h + feet.depth);
      if (left >= right || top >= bottom) return [{ x, y, w, h }];
      return [
        { x, y, w: left - x, h }, { x: right, y, w: x + w - right, h },
        { x: left, y, w: right - left, h: top - y },
        { x: left, y: bottom, w: right - left, h: y + h - bottom },
      ].filter(cell => cell.w > 0 && cell.h > 0);
    });
  }
  return cells;
}

function portal(a: Floor, b: Floor) {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.w, b.x + b.w) - x, h = Math.min(a.y + a.h, b.y + b.h) - y;
  return w >= 0 && h >= 0 && w + h > 0 ? { x, y, w, h } : undefined;
}

// Clip the line to each convex cell and follow only edge-connected intervals.
function straight(a: Point, b: Point, floors: readonly Floor[]) {
  const spans = floors.map(cell => {
    let lo = 0, hi = 1;
    for (const axis of ['x', 'y'] as const) {
      const delta = b[axis] - a[axis], near = cell[axis] - a[axis], far = near + (axis === 'x' ? cell.w : cell.h);
      if (!delta) {
        if (near > 0 || far < 0) return;
      } else {
        lo = Math.max(lo, (delta > 0 ? near : far) / delta);
        hi = Math.min(hi, (delta > 0 ? far : near) / delta);
      }
    }
    if (lo <= hi) return { cell, lo, hi };
  }).filter(span => span !== undefined);
  const reached = new Set(spans.filter(s => s.lo === 0));
  for (const s of reached) {
    if (s.hi === 1) return true;
    for (const next of spans) {
      if (next.lo <= s.hi && s.lo <= next.hi && !reached.has(next) && portal(s.cell, next.cell)) reached.add(next);
    }
  }
  return false;
}
export function inside(p: Point, r: Floor) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
export function project(p: Point, floors: readonly Floor[]): Point {
  const candidates = floors.map(r => ({ x: Math.max(r.x, Math.min(r.x + r.w, p.x)), y: Math.max(r.y, Math.min(r.y + r.h, p.y)) }));
  return candidates.reduce((best, q) => Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? q : best);
}
/** Connected convex floor cells. Portal segments stay within their owning cell. */
export function route(start: Point, end: Point, floors: readonly Floor[]): Point[] | undefined {
  const from = floors.findIndex(r => inside(start, r)), to = floors.findIndex(r => inside(end, r));
  if (from < 0 || to < 0) return undefined;
  if (straight(start, end, floors)) return [end];
  const queue = [from], seen = new Set([from]), previous = new Map<number, { cell: number; portal: Point }>();
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const current = queue[cursor]!;
    if (current === to) {
      const path = [end];
      for (let cell = to; cell !== from;) { const edge = previous.get(cell)!; path.unshift(edge.portal); cell = edge.cell; }
      for (let i = path.length - 2; i >= 0; i--) {
        if (straight(path[i - 1] ?? start, path[i + 1]!, floors)) path.splice(i, 1);
      }
      return path;
    }
    floors.forEach((b, i) => {
      if (seen.has(i)) return;
      const shared = portal(floors[current]!, b);
      if (!shared) return;
      seen.add(i);
      previous.set(i, { cell: current, portal: project(end, [shared]) });
      queue.push(i);
    });
  }
  return undefined;
}
