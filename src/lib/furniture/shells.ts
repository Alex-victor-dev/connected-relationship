import type { RoomArea } from '@/lib/room';
import type { Box2, P2, Scene3D, Solid, Zone3D } from '@/lib/room3d';

/** Structure of an area (floor, walls, pools, stairs, doors): what the future Construir mode edits. Furniture never lives here. */
export type ShellDef = { key: Scene3D; label: string; area: RoomArea; floor: Box2; spawn: P2; solids: Solid[]; zones: Zone3D[] };
const FLOOR8: Box2 = { minX: -3.85, maxX: 3.9, minZ: -3.85, maxZ: 3.9 };
const z = (key: string, label: string, action: Zone3D['action'], minX: number, maxX: number, minZ: number, maxZ: number): Zone3D => ({ key, label, action, minX, maxX, minZ, maxZ });

export const SHELLS: Readonly<Record<Scene3D, ShellDef>> = {
  quarto: { key: 'quarto', label: '🛏️ Quarto', area: 'quarto', floor: FLOOR8, spawn: { x: -0.4, z: 0.8 }, solids: [], zones: [] },
  varanda: { key: 'varanda', label: '🌙 Varanda', area: 'varanda', floor: FLOOR8, spawn: { x: 0, z: 1.5 }, solids: [], zones: [] },
  quintal: { key: 'quintal', label: '🌳 Quintal', area: 'quintal', floor: FLOOR8, spawn: { x: 0, z: 2.6 },
    solids: [{ minX: 0.95, maxX: 3.45, minZ: 0.55, maxZ: 2.45, h: 0.28, water: true }],
    zones: [z('pool', '🏊 Piscininha', 'look', 0.4, 3.9, 0.0, 3.0)] },
  mansao: { key: 'mansao', label: '🏊 Piscina da Mansão', area: 'mansao', floor: FLOOR8, spawn: { x: 0, z: 2.8 },
    solids: [{ minX: -3.9, maxX: 3.9, minZ: -3.9, maxZ: -3.1, h: 3 }, { minX: -1.8, maxX: 1.8, minZ: -1.4, maxZ: 1.0, h: 0.28, water: true }],
    zones: [z('door', '🚪 Entrar na mansão', 'door_in', -1.2, 1.2, -3.1, -1.7), z('big_pool', '🏊 Entre na água para nadar', 'look', -2.2, 2.2, 1.0, 1.6)] },
  mansao_dentro: { key: 'mansao_dentro', label: '🏡 Dentro da mansão', area: 'mansao', floor: FLOOR8, spawn: { x: 0, z: 2.9 },
    solids: [
      ...Array.from({ length: 8 }, (_, i): Solid => ({ minX: -3.85, maxX: -2.65, minZ: -1.57 - i * 0.32, maxZ: -1.23 - i * 0.32, h: 0.3 * (i + 1), step: true })),
      { minX: -2.7, maxX: -2.6, minZ: -3.85, maxZ: -1.75, h: 3 },
    ],
    zones: [z('stairs', '🪜 Suba pela frente da escada', 'look', -2.6, -1.9, -3.9, -1.2), z('door', '🏊 Sair para a piscina', 'door_out', -1.0, 1.0, 2.5, 3.9)] },
};
