import { disconnectAt } from './layout.ts';
import { getTarget, items, type ItemId, type TargetDefinition, type TargetId } from './content.ts';
import type { Run, TargetCommand } from './game.ts';

export function approach(run: Run, id: TargetId) {
  return id === 'clock' && run.facts.includes('mechanism') ? disconnectAt : getTarget(id).at;
}

type TargetState = Pick<TargetDefinition, 'name' | 'verb' | 'action' | 'description'>;

/** Use the same settled state for the default action, the lens and item names. */
export function targetState({ facts }: Run, id: TargetId): TargetState {
  const base = getTarget(id);
  function examine(name: string, description: string, action = 'Examine'): TargetState {
    return { name, description, action, verb: 'inspect' };
  }
  switch (id) {
    case 'portrait':
      if (facts.includes('disabled')) return examine('Silent portrait', 'The portrait is silent. Soot fans out from the grille where a strong draft blew through.', 'Inspect vent');
      break;
    case 'tube':
      if (facts.includes('tubeOpen')) return examine('Open service tube', 'Through the open cleanout: new bellows, a shaped reed and Vale’s mark. Their drive rod leads down to the service clock control.', 'Inspect');
      break;
    case 'clock':
      if (facts.includes('disabled')) return examine(base.name, 'The clock clutch is disengaged. Its drive rod is still, and the false screaming has stopped.', 'Examine stopped clock');
      if (facts.includes('tubeOpen')) return { ...base, action: facts.includes('mechanism') ? 'Disconnect clock' : 'Test mechanism' };
      break;
    case 'cabinet':
      if (facts.includes('cabinetOpen')) return examine('Open cabinet', 'An empty hook. The music-box winding key is safely in my case.');
      break;
    case 'emptyFrame':
      if (facts.includes('released')) return examine('Inhabited portrait', 'The whisper has taken up residence. It is practising a rather grand expression.');
      break;
    case 'chain':
      if (facts.includes('chain')) return examine('Secured chain', 'The chain holds fast to its marked anchor.');
      break;
    case 'mirror':
      if (facts.includes('mirror')) return examine('Inward-facing mirror', 'The bell is reflected in the glass, just as in the engraving.');
      break;
    case 'ward':
      if (facts.includes('ward')) return examine('Restored ward line', 'The chalk line is continuous. The boundary holds.');
      break;
    case 'musicBox':
      if (facts.includes('music')) return examine(base.name, facts.includes('photoLit')
        ? 'The melody plays steadily. Brindle seems clearer in the warm light.'
        : 'The melody plays steadily. Brindle seems clearer. Lantern light on the family photograph may help her remember.');
      break;
    case 'photo':
      if (facts.includes('photoLit')) return examine(base.name, 'A warm impression lingers around the little girl and Brindle’s gloved hand.');
      break;
  }
  return base;
}

export function interaction(run: Run, target: TargetId, item?: ItemId): { label: string; command: TargetCommand } {
  const { name, action, verb } = targetState(run, target);
  if (item) return { label: `Use ${items[item].name} on ${name}`, command: { kind: 'target', target, verb: 'use', item } };
  const label = getTarget(target).destination ? `Go to ${name}` : action === 'Talk' ? `Talk to ${name}` : `${action}: ${name}`;
  return { label, command: { kind: 'target', target, verb } };
}
