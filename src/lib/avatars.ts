export const SKIN_TONES = { light: '#f9dcc4', fair: '#f1c27d', medium: '#d9a066', tan: '#c68642', brown: '#8d5524', deep: '#5c3a1e' } as const;
export const HAIR_COLORS = { black: '#1f1b24', brown: '#5a3825', blonde: '#e3c16f', red: '#b5462f', gray: '#a8adb5', pink: '#e879a6' } as const;
export const OUTFIT_COLORS = { teal: '#14b8a6', rose: '#f43f5e', navy: '#334a7a', amber: '#f59e0b', lilac: '#a78bfa', green: '#22c55e' } as const;
export type SkinTone = keyof typeof SKIN_TONES; export type HairColor = keyof typeof HAIR_COLORS; export type OutfitColor = keyof typeof OUTFIT_COLORS;
export type HairStyle = 'short' | 'long' | 'curly' | 'bun' | 'wavy' | 'buzz';
export type Outfit = 'casual' | 'pajama' | 'work' | 'hoodie';
export type AvatarAccessory = 'none' | 'glasses' | 'headphones' | 'tiara' | 'cap' | 'beard' | VipAccessory;
export type VipAccessory = 'vip_laurel' | 'vip_moon' | 'vip_crown' | 'vip_crystal' | 'vip_imperial' | 'vip_halo';
export const VIP_ACCESSORY_KEYS: VipAccessory[] = ['vip_laurel', 'vip_moon', 'vip_crown', 'vip_crystal', 'vip_imperial', 'vip_halo'];
export interface AvatarLook { skin: SkinTone; hair: HairStyle; hair_color: HairColor; outfit: Outfit; outfit_color: OutfitColor; accessory: AvatarAccessory }
export const HAIR_STYLES: { key: HairStyle; label: string }[] = [
  { key: 'short', label: 'Curto' }, { key: 'buzz', label: 'Raspado' }, { key: 'wavy', label: 'Ondulado' },
  { key: 'curly', label: 'Cacheado' }, { key: 'long', label: 'Longo liso' }, { key: 'bun', label: 'Coque' }];
export const OUTFITS: { key: Outfit; label: string }[] = [
  { key: 'casual', label: 'Casual' }, { key: 'hoodie', label: 'Moletom' }, { key: 'pajama', label: 'Pijama' }, { key: 'work', label: 'Trabalho' }];
export const AVATAR_ACCESSORIES: { key: AvatarAccessory; label: string }[] = [
  { key: 'none', label: 'Nenhum' }, { key: 'glasses', label: 'Óculos' }, { key: 'headphones', label: 'Fone' },
  { key: 'tiara', label: 'Tiara' }, { key: 'cap', label: 'Boné' }, { key: 'beard', label: 'Barba' }];
export const DEFAULT_LOOK: AvatarLook = { skin: 'medium', hair: 'short', hair_color: 'brown', outfit: 'casual', outfit_color: 'teal', accessory: 'none' };
const pick = <T extends string>(v: unknown, allowed: readonly T[], d: T): T => (allowed as readonly unknown[]).includes(v) ? v as T : d;
/** Normalises a stored row (or nothing) into a drawable look; unknown values fall back to defaults. */
export function resolveLook(row?: Partial<Record<keyof AvatarLook, unknown>> | null): AvatarLook {
  return {
    skin: pick(row?.skin, Object.keys(SKIN_TONES) as SkinTone[], DEFAULT_LOOK.skin),
    hair: pick(row?.hair, HAIR_STYLES.map(h => h.key), DEFAULT_LOOK.hair),
    hair_color: pick(row?.hair_color, Object.keys(HAIR_COLORS) as HairColor[], DEFAULT_LOOK.hair_color),
    outfit: pick(row?.outfit, OUTFITS.map(o => o.key), DEFAULT_LOOK.outfit),
    outfit_color: pick(row?.outfit_color, Object.keys(OUTFIT_COLORS) as OutfitColor[], DEFAULT_LOOK.outfit_color),
    accessory: pick(row?.accessory, [...AVATAR_ACCESSORIES.map(a => a.key), ...VIP_ACCESSORY_KEYS], DEFAULT_LOOK.accessory),
  };
}
