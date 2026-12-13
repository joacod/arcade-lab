import type { Fact } from './content.ts';

interface ActionDefinition {
  contact: number; duration: number; fact: Fact; cue: 'sweep' | 'reed' | 'disconnect'; message: string;
}
// Seconds from arrival. Drawing and audio consume the same simulation boundary.
export const actions = {
  sweep: { contact: .32, duration: .82, fact: 'tubeOpen', cue: 'sweep',
    message: 'The extended brush reaches the high grille. You sweep out the soot and lift the latch with its hooked shaft. Bellows and a reed are exposed; the clock lever below is free.' },
  test: { contact: .18, duration: .62, fact: 'mechanism', cue: 'reed',
    message: 'You pull the lower test lever. The portrait screams upstairs. Its draft is explained: bellows, reed, service tube.' },
  disconnect: { contact: .18, duration: .5, fact: 'disabled', cue: 'disconnect',
    message: 'You disconnect the clock linkage. The false screaming stops. The mechanism remains available as evidence.' },
} as const satisfies Record<string, ActionDefinition>;
export type ActionKind = keyof typeof actions;
export interface ActiveAction { kind: ActionKind; elapsed: number; committed: boolean }
