import { actions } from './actions.ts';
import { deductions, evidence, scenes, targets, type TargetDefinition } from './content.ts';
import { conversationErrors, speakers } from './conversation.ts';
import { disconnectAt, entranceLanding, feet, rooms, WORLD, type Floor, type RoomDefinition } from './layout.ts';
import { inside, route } from './navigation.ts';

function validBox({ x, y, w, h }: Floor) {
  return [x, y, w, h].every(Number.isFinite) && x >= 0 && y >= 0 && w > 0 && h > 0
    && x + w <= WORLD.width && y + h <= WORLD.height;
}
/** Authoring errors name the room/target before an invalid case can begin. */
export function contentErrors(roomDefinitions: Record<string, RoomDefinition> = rooms, targetDefinitions: Record<string, TargetDefinition> = targets): string[] {
  const errors = conversationErrors();
  if (!Object.values(feet).every(n => Number.isFinite(n) && n > 0)) errors.push('Wren: invalid footprint');
  for (const [id, room] of Object.entries(roomDefinitions)) {
    if (!room.name.trim()) errors.push(`${id}: missing room name`);
    if (room.solids.some(s => !validBox(s))) errors.push(`${id}: invalid solid footprint`);
    if (!room.floor.length || room.floor.some(f => !validBox(f))) errors.push(`${id}: invalid floor cells`);
    if (!room.floor.some(f => inside(room.entry, f))) errors.push(`${id}: entry must lie on a walkable floor`);
    else if (room.floor.some(f => !route(room.entry, { x: f.x + f.w / 2, y: f.y + f.h / 2 }, room.floor))) {
      errors.push(`${id}: disconnected floor cannot support restored positions`);
    }
  }
  const all = Object.values(targetDefinitions);
  for (const [id, target] of Object.entries(targetDefinitions)) {
    const room = roomDefinitions[target.room];
    if (!room) { errors.push(`${id}: unknown room ${target.room}`); continue; }
    if (!target.name.trim() || !target.action.trim()) errors.push(`${id}: missing target label`);
    if (!validBox(target.hit) || !validBox(target.draw) || !(target.faceX >= 0 && target.faceX <= WORLD.width)) errors.push(`${id}: invalid target geometry`);
    if (id === 'clock' && !route(room.entry, disconnectAt, room.floor)) errors.push('clock: disconnect approach is unreachable');
    if (!route(room.entry, target.at, room.floor)) errors.push(`${id}: approach is unreachable from the room entry`);
    if (target.kind !== 'exit') continue;
    const dest = target.destination && roomDefinitions[target.destination];
    if (!dest) { errors.push(`${id}: unknown destination ${target.destination}`); continue; }
    const doors = all.filter(t => t.room === target.destination && t.destination === target.room);
    if (doors.length !== 1) { errors.push(`${id}: expected one reciprocal door`); continue; }
    if (!dest.floor.length) continue;
    const door = doors[0]!, { point, facing } = entranceLanding(door, dest.floor);
    if ((point.x - door.at.x) * facing <= 0 || !route(point, dest.entry, dest.floor)) errors.push(`${id}: blocked entrance landing`);
  }
  for (const [id, person] of Object.entries(speakers)) {
    const target = targetDefinitions[id];
    if (!target || !['person', 'ghost'].includes(target.kind)) errors.push(`${id}: unknown speaker`);
    if (!person.greeting.trim() || !person.topics.length) errors.push(`${id}: missing greeting or questions`);
  }
  for (const [id, lines] of Object.entries(scenes)) {
    if (!lines.length || lines.some(l => !l.text.trim())) errors.push(`${id}: missing scene text`);
  }
  const pairs = new Set<string>();
  for (const [id, { requires }] of Object.entries(deductions)) {
    const pair = [...requires].sort().join('/');
    if (new Set(requires).size !== 2 || requires.some(e => !Object.hasOwn(evidence, e)) || pairs.has(pair)) errors.push(`${id}: invalid or repeated evidence pair`);
    pairs.add(pair);
  }
  for (const [id, { contact, duration }] of Object.entries(actions)) {
    if (!(contact > 0 && contact < duration && Number.isFinite(duration))) errors.push(`${id}: invalid contact timing`);
  }
  return errors;
}
