import type { SurfaceChoices } from '@/lib/furniture/surfaces';
import { supabase } from '@/integrations/supabase/client';
import type { ExchangeState } from '@/lib/robots';
export const BUCKET = 'surprise-photos';
export async function signedPhoto(path: string | null) {
  if (!path) return null;
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
export const myGiftsQuery = (rel: string, uid: string) => ({
  queryKey: ['surprise-gifts', rel, uid],
  queryFn: async () => {
    const { data, error } = await supabase.from('surprise_gifts').select('*').eq('relationship_id', rel).eq('owner_id', uid);
    if (error) throw error;
    return Promise.all((data ?? []).map(async g => ({ ...g, photoUrl: await signedPhoto(g.photo_path) })));
  },
});
export const exchangesQuery = (rel: string) => ({
  queryKey: ['surprise-exchanges', rel],
  queryFn: async () => {
    const { data, error } = await supabase.from('surprise_exchanges').select('id,phase,host_id,guest_id,created_at,completed').eq('relationship_id', rel).order('created_at', { ascending: false }).limit(20);
    if (error) throw error;
    return data ?? [];
  },
  refetchInterval: 20_000,
});
export const exchangeStateQuery = (id: string) => ({
  queryKey: ['surprise-exchange', id],
  queryFn: async () => {
    const { data, error } = await supabase.rpc('surprise_exchange_state', { _id: id });
    if (error) throw error;
    return data as unknown as ExchangeState;
  },
  refetchInterval: 10_000,
});
export async function exchangeAction(id: string | null, op: string, slot?: number) {
  const args: { _id: string; _op: string; _slot?: number } = { _id: id ?? '00000000-0000-0000-0000-000000000000', _op: op };
  if (slot !== undefined) args._slot = slot;
  const { data, error } = await supabase.rpc('surprise_exchange_action', args);
  if (error) throw new Error(error.message);
  return data as string;
}
export const robotStylesQuery = (rel: string) => ({
  queryKey: ['robot-styles', rel],
  queryFn: async () => {
    const { data, error } = await supabase.from('surprise_robot_styles').select('owner_id,slot,nickname,skin,accessory').eq('relationship_id', rel);
    if (error) throw error;
    return data ?? [];
  },
});
export async function saveRobotStyle(rel: string, uid: string, slot: number, v: { nickname: string; skin: string; accessory: string }) {
  const { error } = await supabase.from('surprise_robot_styles').upsert({ relationship_id: rel, owner_id: uid, slot, nickname: v.nickname.trim().slice(0, 24), skin: v.skin, accessory: v.accessory });
  if (error) throw new Error(error.message);
}
export const coupleAvatarsQuery = (rel: string) => ({
  queryKey: ['couple-avatars', rel],
  queryFn: async () => {
    const { data, error } = await supabase.from('couple_avatars').select('owner_id,skin,hair,hair_color,outfit,outfit_color,accessory').eq('relationship_id', rel);
    if (error) throw error;
    return data ?? [];
  },
});
export async function saveCoupleAvatar(rel: string, uid: string, v: import('@/lib/avatars').AvatarLook) {
  const { error } = await supabase.from('couple_avatars').upsert({ relationship_id: rel, owner_id: uid, ...v });
  if (error) throw new Error(error.message);
}
export const coupleRoomQuery = (rel: string) => ({
  queryKey: ['couple-room', rel],
  queryFn: async () => {
    const { data, error } = await supabase.from('couple_room_state').select('owner_id,spot,updated_at').eq('relationship_id', rel);
    if (error) throw error;
    return data ?? [];
  },
  refetchInterval: 30_000,
});
export const roomEventsQuery = (rel: string) => ({
  queryKey: ['couple-room-events', rel],
  queryFn: async () => {
    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    const { data, error } = await supabase.from('couple_room_events').select('id,sender_id,kind,spot,body,response,created_at')
      .eq('relationship_id', rel).gte('created_at', since).order('created_at', { ascending: false }).limit(50);
    if (error) throw error;
    return data ?? [];
  },
});
export async function sendRoomEvent(rel: string, uid: string, event: { kind: 'say' | 'invite' | 'touch'; spot?: string; body?: string }) {
  const { error } = await supabase.from('couple_room_events').insert({ relationship_id: rel, sender_id: uid, kind: event.kind, spot: event.spot ?? null, body: event.body ?? '' });
  if (error) throw new Error(error.message);
}
export async function respondRoomInvite(id: string, accept: boolean) {
  const { error } = await supabase.rpc('respond_room_invite', { _id: id, _accept: accept });
  if (error) throw new Error(error.message);
}
export async function saveRoomSpot(rel: string, uid: string, spot: import('@/lib/room').RoomSpot) {
  const { error } = await supabase.from('couple_room_state').upsert({ relationship_id: rel, owner_id: uid, spot, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}
export const fridgeNotesQuery = (rel: string) => ({
  queryKey: ['couple-fridge', rel],
  queryFn: async () => {
    const { data, error } = await supabase.from('couple_fridge_notes').select('id,author_id,body,color,magnet,created_at')
      .eq('relationship_id', rel).order('created_at', { ascending: false }).limit(60);
    if (error) throw error;
    return data ?? [];
  },
});
export async function postFridgeNote(rel: string, uid: string, note: { body: string; color: string; magnet: string }) {
  const { error } = await supabase.from('couple_fridge_notes').insert({ relationship_id: rel, author_id: uid, body: note.body.trim(), color: note.color, magnet: note.magnet });
  if (error) throw new Error(error.message);
}
export async function removeFridgeNote(id: string) {
  const { error } = await supabase.from('couple_fridge_notes').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export const economyQuery = (rel: string) => ({
  queryKey: ['couple-economy', rel],
  queryFn: async () => {
    const [claims, purchases, balance, upgrades, resales] = await Promise.all([
      supabase.from('couple_mission_claims').select('mission_key,period,coins').eq('relationship_id', rel),
      supabase.from('couple_purchases').select('id,item_key,cost,status,proposed_by').eq('relationship_id', rel).order('created_at', { ascending: false }),
      supabase.rpc('couple_balance', { _rel: rel }),
      supabase.from('couple_furniture_upgrades').select('instance_id,level').eq('relationship_id', rel),
      supabase.from('couple_resales').select('id,item_key,refund,proposed_by').eq('relationship_id', rel).eq('status', 'proposed'),
    ]);
    if (resales.error) throw resales.error;
    if (upgrades.error) throw upgrades.error;
    const levels: Record<string, number> = {};
    for (const u of upgrades.data ?? []) levels[u.instance_id] = Math.max(levels[u.instance_id] ?? 1, u.level);
    if (claims.error) throw claims.error;
    if (purchases.error) throw purchases.error;
    if (balance.error) throw balance.error;
    return { claims: claims.data ?? [], purchases: purchases.data ?? [], balance: balance.data ?? 0, levels, resales: resales.data ?? [] };
  },
});
export async function upgradeFurniture(rel: string, instanceId: string, level: number) {
  const { error } = await supabase.rpc('upgrade_couple_furniture', { _rel: rel, _instance: instanceId, _level: level });
  if (error) throw new Error(error.message.includes('insufficient_coins') ? 'Moedas insuficientes para este aprimoramento.' : 'Não foi possível aprimorar agora. Tente novamente.');
}
export async function proposeResale(rel: string, item: string) {
  const { error } = await supabase.rpc('propose_couple_resale', { _rel: rel, _item: item });
  if (error) throw new Error('Não foi possível propor a venda agora.');
}
export async function answerResale(id: string, accept: boolean) {
  const { error } = await supabase.rpc('answer_couple_resale', { _id: id, _accept: accept });
  if (error) throw new Error(error.message.includes('partner_only') ? 'Quem aprova a venda é o seu par.' : 'Não foi possível responder à venda.');
}
export async function claimMission(rel: string, key: string) {
  const { data, error } = await supabase.rpc('claim_couple_mission', { _rel: rel, _key: key });
  if (error) throw new Error(error.message);
  return data;
}
export async function proposePurchase(rel: string, item: string) {
  const { error } = await supabase.rpc('propose_couple_purchase', { _rel: rel, _item: item });
  if (error) throw new Error(error.message);
}
export async function answerPurchase(id: string, accept: boolean) {
  const { error } = await supabase.rpc('answer_couple_purchase', { _id: id, _accept: accept });
  if (error) throw new Error(error.message);
}

/** Couple picture for the shop frame, stored privately at couple-frame/<rel>/frame. */
export const frameQuery = (rel: string) => ({
  queryKey: ['couple-frame', rel],
  queryFn: async () => {
    const { data: files } = await supabase.storage.from('couple-frame').list(rel);
    if (!files?.some(f => f.name === 'frame')) return null;
    const { data } = await supabase.storage.from('couple-frame').createSignedUrl(`${rel}/frame`, 3600);
    return data?.signedUrl ?? null;
  },
});
export async function uploadFramePhoto(rel: string, file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error('Use uma foto JPG, PNG ou WebP de até 5 MB.');
  const { error } = await supabase.storage.from('couple-frame').upload(`${rel}/frame`, file, { upsert: true, contentType: file.type });
  if (error) throw new Error(error.message);
}

/** Where the couple placed each owned decoration; missing rows fall back to the shop default. */
export const decorLayoutQuery = (rel: string) => ({
  queryKey: ['couple-decor', rel],
  queryFn: async () => {
    const { data, error } = await supabase.from('couple_decor_layout').select('item_key,x,y').eq('relationship_id', rel);
    if (error) throw error;
    return Object.fromEntries((data ?? []).map(r => [r.item_key, { x: Number(r.x), y: Number(r.y) }])) as Record<string, { x: number; y: number }>;
  },
});
export async function saveDecorPosition(rel: string, item: string, x: number, y: number) {
  const clamp = (v: number) => Math.round(Math.min(96, Math.max(4, v)) * 10) / 10;
  const { error } = await supabase.from('couple_decor_layout').upsert({ relationship_id: rel, item_key: item, x: clamp(x), y: clamp(y), updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

export type SharedLayout3D = { positions: { id: string; x: number; z: number; rotation: number; stored?: boolean; on?: string; variant?: string; movedTo?: import('@/lib/room3d').Scene3D }[]; version: number; updated_by: string };
export const layout3dQuery = (rel: string) => ({
  queryKey: ['couple-layout-3d', rel],
  queryFn: async (): Promise<Record<string, SharedLayout3D>> => {
    const { data, error } = await supabase.from('couple_room_layout_3d').select('scene, positions, version, updated_by').eq('relationship_id', rel);
    if (error) throw error;
    return Object.fromEntries((data ?? []).map(r => [r.scene, { positions: (Array.isArray(r.positions) ? r.positions : []) as SharedLayout3D['positions'], version: r.version, updated_by: r.updated_by }]));
  },
});
export const finishesQuery = (rel: string) => ({
  queryKey: ['couple-finishes', rel],
  queryFn: async (): Promise<Record<string, Partial<SurfaceChoices>>> => {
    const { data, error } = await supabase.from('couple_room_finishes').select('scene, finishes').eq('relationship_id', rel);
    if (error) throw error;
    return Object.fromEntries((data ?? []).map(r => [r.scene, r.finishes as Partial<SurfaceChoices>]));
  },
});
export async function saveFinishes(rel: string, scene: string, finishes: Partial<SurfaceChoices>, me: string) {
  const { error } = await supabase.from('couple_room_finishes').upsert({ relationship_id: rel, scene, finishes, updated_by: me, updated_at: new Date().toISOString() });
  if (error) throw new Error('Não foi possível salvar o acabamento agora.');
}
export async function saveLayout3D(rel: string, scene: string, positions: SharedLayout3D['positions'], expected: number) {
  const { data, error } = await supabase.rpc('save_couple_layout_3d', { _rel: rel, _scene: scene, _positions: positions, _expected: expected });
  if (error) throw new Error(error.message.includes('stale_layout') ? 'stale' : 'Não foi possível salvar a arrumação agora.');
  return data as number;
}
