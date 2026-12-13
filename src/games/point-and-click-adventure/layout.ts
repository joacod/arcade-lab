import { carve, project } from './navigation.ts';

export const WORLD = { width: 960, height: 540 };
export interface Point { x: number; y: number }
export interface Floor extends Point { w: number; h: number }
export const floorBounds = { x: 45, y: 365, w: 870, h: 140 };
export const feet = { halfWidth: 18, depth: 16 };
export interface RoomDefinition { name: string; floor: Floor[]; entry: Point; solids: Floor[]; table?: Floor }

function room(name: string, entryX: number, solids: Floor[], table?: Floor): RoomDefinition {
  // Wall-side furniture leaves no passage behind it.
  if (table) solids.push({ x: table.x, y: floorBounds.y, w: table.w, h: table.y + table.h - floorBounds.y });
  const floor = carve(floorBounds, solids, feet);
  return { name, entry: { x: entryX, y: 460 }, solids, floor, ...(table && { table }) };
}
export const rooms = {
  hall: room('Great Hall', 475, [
    { x: 217, y: 381, w: 41, h: 14 }, // Evelyn
    { x: 622, y: 381, w: 41, h: 14 }, // Vale
    { x: 717, y: 365, w: 76, h: 26 }, // crate
  ]),
  gallery: room('Portrait Gallery', 110, []),
  library: room('Library', 110, [], { x: 230, y: 375, w: 325, h: 80 }),
  kitchen: room('Servants’ Kitchen', 110, [
    { x: 708, y: 365, w: 79, h: 20 }, // cabinet
  ], { x: 230, y: 368, w: 115, h: 48 }),
  bell: room('Bell Chamber', 110, []),
};
export type RoomId = keyof typeof rooms;

function place(room: RoomId, x: number, y: number, w: number, h: number, stanceX: number, stanceY = 405) {
  const draw = { x, y, w, h };
  return { room, draw, hit: { ...draw }, faceX: x + w / 2, at: { x: stanceX, y: stanceY } };
}
function door(room: RoomId, x: number) { return place(room, x, 245, 64, 145, x + 32); }

export const layout = {
  evelyn: place('hall', 205, 245, 65, 145, 145),
  vale: place('hall', 610, 240, 65, 150, 546),
  crate: place('hall', 700, 320, 110, 70, 821),
  whisper: place('hall', 390, 205, 85, 110, 358),
  hallGallery: door('hall', 855), hallLibrary: door('hall', 55),
  portrait: place('gallery', 210, 135, 120, 155, 352),
  oswald: place('gallery', 600, 230, 90, 165, 544),
  emptyFrame: place('gallery', 420, 170, 100, 125, 398),
  bellDoor: door('gallery', 850), galleryHall: door('gallery', 55), galleryKitchen: door('gallery', 740),
  journal: place('library', 250, 330, 120, 55, 373, 475),
  musicBox: place('library', 440, 330, 85, 60, 417, 475),
  photo: place('library', 650, 195, 95, 105, 770),
  brindle: place('library', 560, 240, 70, 155, 690),
  libraryHall: door('library', 55), libraryKitchen: door('library', 855),
  brush: place('kitchen', 250, 330, 70, 45, 346, 442),
  poker: place('kitchen', 380, 260, 35, 120, 458),
  tube: place('kitchen', 515, 95, 125, 90, 664, 381),
  clock: place('kitchen', 550, 265, 75, 70, 681, 386),
  cabinet: place('kitchen', 690, 235, 115, 150, 819),
  kitchenLibrary: door('kitchen', 55), kitchenGallery: door('kitchen', 855),
  chain: place('bell', 240, 270, 65, 125, 338),
  ward: place('bell', 350, 370, 135, 25, 483, 448),
  mirror: place('bell', 680, 195, 90, 155, 656),
  guest: place('bell', 788, 155, 160, 175, 754),
  housing: place('bell', 445, 90, 170, 260, 603),
  bellGallery: door('bell', 55),
};
export type Placement = ReturnType<typeof place>;
// The red handle swings down when the drive is disengaged.
export const disconnectAt = { x: 670, y: 424 };
export const serviceAssembly = { x: 510, y: 40, w: 150, h: 300 };

export function entranceLanding(entrance: Placement, floor = rooms[entrance.room].floor) {
  const { at } = entrance;
  const facing = at.x > WORLD.width / 2 ? -1 : 1;
  return { facing, point: project({ x: at.x + facing * 60, y: at.y }, floor) };
}
