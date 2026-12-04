export type RoomSpot = 'bed' | 'desk' | 'sofa' | 'kitchen' | 'shelf';

export const ROOM_SPOTS: ReadonlyArray<{ key: RoomSpot; label: string; status: string; x: number; y: number }> = [
  { key: 'bed', label: 'Cama', status: 'Descansando', x: 22, y: 76 },
  { key: 'desk', label: 'Mesa', status: 'Trabalhando', x: 73, y: 76 },
  { key: 'sofa', label: 'Sofá', status: 'Relaxando no sofá', x: 48, y: 77 },
  { key: 'kitchen', label: 'Cozinha', status: 'Na cozinha', x: 87, y: 63 },
  { key: 'shelf', label: 'Prateleira dos robôs', status: 'Perto dos robôs', x: 49, y: 48 },
];

/** Stored or missing positions always resolve to a known place in the room. */
export function resolveRoomSpot(value?: string | null): RoomSpot {
  return ROOM_SPOTS.some(s => s.key === value) ? value as RoomSpot : 'sofa';
}

export function getRoomSpot(value?: string | null) {
  const key = resolveRoomSpot(value);
  return ROOM_SPOTS.find(s => s.key === key)!;
}

/** Elapsed time describes the saved position; it does not claim the partner is online. */
export function formatRoomActivity(value?: string | null, now = Date.now()): string {
  if (!value) return 'Sem posição salva';
  const elapsed = Math.max(0, now - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return 'Agora';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'há 1 dia' : `há ${days} dias`;
}
