import { layout, rooms, type RoomId, type Placement } from './layout.ts';
export const itemIds = ['lens', 'lantern', 'bellows', 'fork', 'chalk', 'brush', 'poker', 'longBrush', 'cabinetKey', 'windingKey'] as const;
export type ItemId = typeof itemIds[number];
export const startingItems: readonly ItemId[] = ['lens', 'lantern', 'bellows', 'fork', 'chalk'];
export const items: Record<ItemId, { name: string; description: string }> = {
  lens: { name: 'Magnifying glass', description: 'An ordinary lens. Excellent for physical clues; refreshingly unimpressed by spirits.' },
  lantern: { name: 'Spirit lantern', description: 'Raking light reveals spirits and impressions. For a loose spirit: use the bellows, close the shutter, then sound the fork. Holds one presence.' },
  bellows: { name: 'Hand bellows', description: 'Attached to the lantern’s intake. Draws in loose or weakened spirits. Strong, anchored ghosts will merely be offended.' },
  fork: { name: 'Tuning fork', description: 'Seals a spirit only after the lantern shutter is closed. No ear for music required.' },
  chalk: { name: 'Ward chalk', description: 'Enough chalk to repair a ward. Wren refuses to economize on the one part of his profession that works.' },
  brush: { name: 'Cleaning brush', description: 'A detachable brush head with a short handle and a threaded socket. The kitchen tube is beyond its reach.' },
  poker: { name: 'Fireplace poker', description: 'Long, narrow, with a threaded end. It reaches the service tube, but cannot sweep away the blockage.' },
  longBrush: { name: 'Extended brush', description: 'Brush fitted to poker. Considerable reach, absolutely no prestige.' },
  cabinetKey: { name: 'Household key', description: 'Evelyn’s key to the kitchen cabinet. Borrowed with permission, an unusual development.' },
  windingKey: { name: 'Winding key', description: 'The square socket fits the family music box.' },
};
export const factIds = ['introduced', 'whisperLit', 'tutorial', 'released', 'vent', 'mark', 'tubeOpen', 'mechanism', 'disabled', 'cabinetOpen', 'music', 'photoLit', 'testimony', 'record', 'voice', 'fraud', 'guardians', 'confronted', 'chain', 'ward', 'mirror', 'finished'] as const;
export type Fact = typeof factIds[number];
export const evidence = {
  vent: { name: 'A draft behind the scream', text: 'Soot has blown out from the portrait grille. Air was forced through it from behind.', source: 'Portrait vent · physical observation' },
  mechanism: { name: 'A manufactured scream', text: 'Testing the new bellows and reed reproduces the portrait scream through the service tube.', source: 'Kitchen mechanism · experiment' },
  mark: { name: 'Vale’s restoration mark', text: 'The new brass fittings in the restoration crate bear Vale’s V inside a diamond.', source: 'Restoration crate · physical observation' },
  record: { name: 'The keeper’s account', text: 'The household ward keeps the Thirteenth Guest inside. Restore chain, chalk boundary and inward mirror. The bell housing secures a captured Guest.', source: 'Keeper’s journal and engraving · document' },
  testimony: { name: 'Brindle remembers', text: 'Brindle and Oswald guarded the bell. Vale loosened its restraint, and the household drove him away.', source: 'Mrs. Brindle · testimony' },
  voice: { name: 'A voice without its owner', text: 'Vale’s reassurance echoed upstairs while he stood silent below.', source: 'Great Hall · observation' },
} as const;
export type EvidenceId = keyof typeof evidence;
export const deductions = {
  fraud: { name: 'The portrait scare is manufactured', requires: ['vent', 'mechanism'] },
  guardians: { name: 'The household ghosts guard a prison', requires: ['record', 'testimony'] },
} as const satisfies Record<string, { name: string; requires: readonly [EvidenceId, EvidenceId] }>;
export type DeductionId = keyof typeof deductions;
export interface TargetDefinition extends Placement {
  name: string; kind: 'person' | 'ghost' | 'prop' | 'exit';
  action: string; verb: 'inspect' | 'interact'; description: string; destination?: RoomId;
}
function prop(position: Placement, name: string, action: string, description: string,
  kind: TargetDefinition['kind'] = 'prop', verb: TargetDefinition['verb'] = 'interact'): TargetDefinition {
  return { ...position, name, kind, action, verb, description };
}
function exit(position: Placement, destination: RoomId, name = rooms[destination].name): TargetDefinition {
  return { ...prop(position, name, 'Enter', 'A passage to the ' + rooms[destination].name.toLowerCase() + '.', 'exit'), destination };
}
export const targets = {
  evelyn: prop(layout.evelyn, 'Lady Evelyn', 'Talk', 'A practical woman regarding a very impractical inheritance.', 'person'),
  vale: prop(layout.vale, 'Professor Vale', 'Talk', 'An antiquarian with polished boots and remarkably unpolished explanations.', 'person'),
  crate: prop(layout.crate, 'Restoration crate', 'Examine', 'New brass fittings. Each bears Vale’s distinctive V inside a diamond.', 'prop', 'inspect'),
  whisper: prop(layout.whisper, 'Loose whisper', 'Listen', 'Something small and ill-mannered circles the chandelier.', 'ghost'),
  hallGallery: exit(layout.hallGallery, 'gallery'),
  hallLibrary: exit(layout.hallLibrary, 'library'),
  portrait: prop(layout.portrait, 'Screaming portrait', 'Inspect vent', 'The scream bends the candle flame away from the grille and shifts soot. A physical draft.', 'prop', 'inspect'),
  oswald: prop(layout.oswald, 'Sir Oswald', 'Talk', 'A headless knight holding his head. The heavy chain runs toward the bell door.', 'ghost'),
  emptyFrame: prop(layout.emptyFrame, 'Empty portrait', 'Examine', 'An empty silver-lined frame. A small household echo could make itself at home.', 'prop', 'inspect'),
  bellDoor: exit(layout.bellDoor, 'bell'),
  galleryHall: exit(layout.galleryHall, 'hall'),
  galleryKitchen: exit(layout.galleryKitchen, 'kitchen', 'Kitchen passage'),
  journal: prop(layout.journal, 'Keeper’s journal', 'Read', 'Beside a ward engraving: spirits face inward around a chained bell. Its caption says CONTAINMENT, not summoning.', 'prop', 'inspect'),
  musicBox: prop(layout.musicBox, 'Music box', 'Examine', 'A few notes, then silence. Its square winding socket is empty. Brindle fades with the tune.', 'prop', 'inspect'),
  photo: prop(layout.photo, 'Family photograph', 'Examine', 'The household in happier days. Brindle’s gloved hand rests beside the familiar music box.', 'prop', 'inspect'),
  brindle: prop(layout.brindle, 'Mrs. Brindle', 'Talk', 'The housekeeper’s silhouette flickers whenever the music stops.', 'ghost'),
  libraryHall: exit(layout.libraryHall, 'hall'),
  libraryKitchen: exit(layout.libraryKitchen, 'kitchen'),
  brush: prop(layout.brush, 'Cleaning brush', 'Take', items.brush.description),
  poker: prop(layout.poker, 'Fireplace poker', 'Take', items.poker.description),
  tube: prop(layout.tube, 'Service tube', 'Inspect', 'The soot-choked cleanout is high above my head. Its latch and grille are beyond the short brush. A drive rod runs down to the clock control below.', 'prop', 'inspect'),
  clock: prop(layout.clock, 'Service clock control', 'Try lever', 'A clockwork drive and engagement lever within reach. Its rod connects to the high cleanout.'),
  cabinet: prop(layout.cabinet, 'Household cabinet', 'Open', 'A winding key hangs behind the locked glass.'),
  kitchenLibrary: exit(layout.kitchenLibrary, 'library'),
  kitchenGallery: exit(layout.kitchenGallery, 'gallery'),
  chain: prop(layout.chain, 'Loose chain', 'Attach chain', 'The chain has slipped free of its marked anchor. Oswald was trying to put it back.'),
  ward: prop(layout.ward, 'Broken ward line', 'Examine', 'A clean gap interrupts the chalk boundary. The keeper’s diagram shows a continuous line.', 'prop', 'inspect'),
  mirror: prop(layout.mirror, 'Ward mirror', 'Turn inward', 'The mirror faces the window. The engraving places its reflection toward the bell.'),
  guest: prop(layout.guest, 'Thirteenth Guest', 'Address', 'A borrowed face hovers beside the bell, clear of its broken silver housing.', 'ghost'),
  housing: prop(layout.housing, 'Bell housing', 'Secure lantern', 'A silver-lined recess and latch, made to secure a spirit vessel inside the repaired ward.'),
  bellGallery: exit(layout.bellGallery, 'gallery'),
} satisfies Record<keyof typeof layout, TargetDefinition>;
export type TargetId = keyof typeof targets;
export const targetIds = Object.keys(targets) as TargetId[];
export const getTarget = (id: TargetId): TargetDefinition => targets[id];
export interface Line { speaker: string; text: string }
export const speakerNames = ['Wren', 'Brindle', 'Oswald', 'Vale', 'Evelyn', 'Professor Lucien Vale', 'Vale’s voice · upstairs', 'The great bell', 'The whisper, in its portrait'] as const;
export type Speaker = typeof speakerNames[number];
type AuthoredLine = { speaker: Speaker; text: string };
export const invitation = {
  title: 'Letter from Professor Vale',
  lines: [
    { speaker: 'Professor Lucien Vale', text: 'Mr. Percival Wren, Consulting Detective of Unnatural Affairs — Your presence is requested at Blackthorn Castle. The household spirits have become violent. The portraits scream, and a ghostly knight bars the bell door.' },
    { speaker: 'Professor Lucien Vale', text: 'Remove these troublesome presences, particularly the knight, before the great bell strikes thirteen. Lady Evelyn Blackthorn will receive you. Your customary fee will be paid. — Professor Lucien Vale, Blackthorn Castle, 1889.' },
  ],
} satisfies { title: string; lines: AuthoredLine[] };
export const scenes = {
  testimony: [
    { speaker: 'Brindle', text: 'That melody. Evelyn used to hide here when the storms came. Keep your light on the photograph, please. It helps me remember myself.' },
    { speaker: 'Wren', text: 'What happened at the bell?' },
    { speaker: 'Brindle', text: 'We kept the Thirteenth Guest INSIDE. Oswald’s chain was a restraint. Vale loosened it. We drove him back before he could free it.' },
    { speaker: 'Brindle', text: 'Read the keeper’s journal. Chain, boundary, inward mirror. We were the guards, Mr. Wren. Whoever hired you knows that.' },
  ],
  confrontation: [
    { speaker: 'Wren', text: 'The portrait is connected to your new bellows, Professor. The spirits are keeping something imprisoned. You hired me to remove its guards.' },
    { speaker: 'Vale', text: 'I manufactured a few disturbances. The Guest promised me command of the dead. Imagine the people who would pay to speak to them!' },
    { speaker: 'Vale’s voice · upstairs', text: 'I assure you, there is a perfectly rational explanation.' },
    { speaker: 'Wren', text: 'Then tell me what color coat I am wearing.' },
    { speaker: 'Vale’s voice · upstairs', text: 'I assure you, there is a perfectly rational explanation.' },
    { speaker: 'Oswald', text: 'It is rehearsing him. It means to leave wearing his identity. Come. Restore the chain, chalk boundary and inward mirror. Then your little lantern may stand a chance.' },
  ],
  ending: [
    { speaker: 'The great bell', text: 'Twelve strokes. This time, it stops.' },
    { speaker: 'Evelyn', text: 'The household may, of course, remain.' },
    { speaker: 'Brindle', text: 'How generous. We had not intended to ask.' },
    { speaker: 'Wren', text: 'One haunting investigated. One haunting preserved. One guest removed. I shall send the invoice.' },
  ],
} satisfies Record<string, readonly AuthoredLine[]>;
export const whisperCoda = { speaker: 'The whisper, in its portrait', text: 'Do you take apprentices?' } satisfies AuthoredLine;
export type SceneId = keyof typeof scenes;
export const sceneResults = {
  testimony: { title: 'Brindle’s account of the bell', facts: ['testimony'], bell: false },
  confrontation: { title: 'Confronting Professor Vale', facts: ['confronted', 'voice'], bell: true },
  ending: { title: 'Case closed', facts: ['finished'], bell: true },
} as const satisfies Record<SceneId, { title: string; facts: readonly Fact[]; bell: boolean }>;
