import { SAVE_KEY, snapshot, readEnvelope, encode } from './save.ts';
import type { Run } from './game.ts';
/** Browser storage stays outside the pure story. One atomic envelope holds two snapshots. */
export function createSaveStore(storage: Pick<Storage, 'getItem' | 'setItem'>, report: (message: string) => void) {
  let expected: string | null = null, writable = true;
  try { expected = storage.getItem(SAVE_KEY); }
  catch { writable = false; report('Local saving is unavailable. This visit can continue.'); }
  let saved = readEnvelope(expected);
  if (expected !== null && !saved?.current) {
    writable = false;
    report(saved?.previous ? 'Latest save damaged. Backup available. Saving is off for this visit.' : 'Unreadable save preserved. Saving is off for this visit.');
  }
  return {
    available(previous = false) { return !!(previous ? saved?.previous : saved?.current); },
    load(previous = false) { const candidate = previous ? saved?.previous : saved?.current; return candidate ? structuredClone(candidate) : undefined; },
    write(run: Run) {
      if (run.pending || run.dialogue) { report('Saving after this interaction…'); return false; }
      if (!writable) return false;
      try {
        if (storage.getItem(SAVE_KEY) !== expected) { writable = false; report('A different tab changed this save. Saving is off. Reopen to load it.'); return false; }
        const old = saved?.current ? snapshot(saved.current) : null;
        const current = snapshot(run);
        if (old && JSON.stringify(current) === JSON.stringify(old)) { report(''); return true; }
        const raw = encode(current, old);
        const next = readEnvelope(raw);
        if (!next?.current || (old && !next.previous)) {
          report('Cannot save this case. Existing data has been kept intact.');
          return false;
        }
        storage.setItem(SAVE_KEY, raw); expected = raw; saved = next;
        report(''); return true;
      } catch { report('Could not save locally. Your current adventure is still playable.'); return false; }
    },
  };
}
