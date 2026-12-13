import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

export const rooms = ['hall', 'gallery', 'library', 'kitchen', 'bell'];
export const sheets = ['cast', 'walk', 'props', 'equipment', 'service'];
// Names describe source cells, including the older tube and keys drawings.
const grids = {
  props: [5, 5, ['door', 'crate', 'portraitScream', 'portraitQuiet', 'emptyFrame',
    'inhabitedFrame', 'journal', 'musicBox', 'photo', 'brush', 'poker', 'tubeClosed', 'tubeOpen', 'cabinetClosed', 'cabinetOpen',
    'chainLoose', 'chainAttached', 'mirrorOut', 'mirrorIn', 'housing', 'whisper', 'lantern', 'bellows', 'fork', 'keys']],
  equipment: [3, 3, ['lens', 'chalk', 'longBrush', 'cabinetKey', 'windingKey', 'casebook', 'table', 'brush', 'satchel']],
  cast: [4, 2, ['idle', 'reach', 'lantern', 'evelyn', 'vale', 'oswald', 'brindle', 'guest']],
  walk: [4, 2, ['walkA', 'walkB', 'walkC', 'walkD', 'walkE', 'walkF', 'walkG', 'walkH']],
};

export async function frames(file, sheet, padding) {
  const [columns, rows, names] = grids[sheet];
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return Object.fromEntries(names.map((name, i) => {
    const col = i % columns, row = Math.floor(i / columns);
    const x0 = Math.round(col * info.width / columns), y0 = Math.round(row * info.height / rows);
    const x1 = Math.round((col + 1) * info.width / columns), y1 = Math.round((row + 1) * info.height / rows);
    let left = x1, top = y1, right = -1, bottom = -1;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (data[(y * info.width + x) * 4 + 3] > 32) {
        left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
      }
    }
    if (right < 0) throw new Error(`Empty drawing in ${file}: ${name}`);
    left = Math.max(x0, left - padding); top = Math.max(y0, top - padding);
    right = Math.min(x1 - 1, right + padding); bottom = Math.min(y1 - 1, bottom + padding);
    return [name, { x: left, y: top, w: right - left + 1, h: bottom - top + 1 }];
  }));
}

// Encode once in memory. Check mode never opens an output for writing.
export function exporter(root, names = [...rooms, ...sheets]) {
  const { values: { check }, positionals } = parseArgs({
    options: { check: { type: 'boolean' } }, allowPositionals: true,
  });
  if (positionals.length && !check) throw new Error('Pass --check to select sheets.');
  for (const name of positionals) if (!names.includes(name)) throw new Error(`Choose from ${names.join(', ')}`);
  const selected = name => !positionals.length || positionals.includes(name);
  async function emit(name, content) {
    const path = new URL(name, root);
    if (!check) return writeFile(path, content);
    const committed = await readFile(path);
    if (!committed.equals(Buffer.from(content))) {
      console.error(`Stale export: ${path.pathname}`);
      process.exitCode = 1;
    } else console.log(`Matches ${name}`);
  }
  return { selected, emit };
}
