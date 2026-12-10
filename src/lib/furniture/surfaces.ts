/** Couple-shared surface finishes (couple_room_finishes); independent from ownership, room bounds and physics. */
export type Surface = 'floor' | 'wall';
export type FinishColor = 'pearl' | 'sage' | 'rose' | 'stone';
export type FinishPattern = 'planks' | 'tiles' | 'plain' | 'panels' | 'brick';
export type Finish = { color: FinishColor; pattern: FinishPattern };
export type SurfaceChoices = Record<Surface, Finish>;
export const DEFAULT_FINISHES: SurfaceChoices = {
  floor: { color: 'stone', pattern: 'planks' },
  wall: { color: 'pearl', pattern: 'plain' },
};
