/** Weekly couple missions; the server re-checks each one before paying coins. */
export const MISSIONS = [
  { key: 'evaluate', emoji: '📊', title: 'Avaliar uma área', how: 'Um de vocês registra uma avaliação nesta semana.', coins: 40 },
  { key: 'together', emoji: '💞', title: 'Ficar juntinho', how: 'Aceitar um convite no Cantinho.', coins: 30 },
  { key: 'fridge', emoji: '🧲', title: 'Recado na geladeira', how: 'Colar um bilhete na geladeira.', coins: 20 },
  { key: 'touch', emoji: '🤗', title: 'Três carinhos', how: 'Mandar 3 beijinhos, abraços ou cafunés.', coins: 15 },
  { key: 'talk', emoji: '💬', title: 'Bater papo', how: 'Mandar 5 falas no quartinho.', coins: 15 },
] as const;

export type ShopItem = { key: string; emoji: string; title: string; description: string; cost: number; kind: 'area' | 'pet' };
/** Costs mirror public.shop_item_cost; the server price is the one charged. */
export const SHOP: ShopItem[] = [
  { key: 'quintal', emoji: '🌳', title: 'Quintal', description: 'Churrasqueira, balanço, piscininha e casinha do pet.', cost: 150, kind: 'area' },
  { key: 'pet_dog', emoji: '🐶', title: 'Adotar um cachorrinho', description: 'Ele passeia pelo Cantinho com vocês.', cost: 120, kind: 'pet' },
  { key: 'pet_cat', emoji: '🐱', title: 'Adotar um gatinho', description: 'Ele cochila e passeia pelo Cantinho.', cost: 120, kind: 'pet' },
  { key: 'casa_grande', emoji: '🏡', title: 'Casa grande com piscina', description: 'O sonho do casal: uma casa enorme com piscina. Juntem muitas moedinhas!', cost: 10000, kind: 'area' },
  { key: 'pet_bunny', emoji: '🐰', title: 'Adotar um coelhinho', description: 'Pulinhos fofos pelo Cantinho.', cost: 90, kind: 'pet' },
];

export function weekStart(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

export type Purchase = { id: string; item_key: string; cost: number; status: string; proposed_by: string };

/** Only one pet per couple: the owned one is shown in the room. */
export function ownedPet(purchases: Purchase[]) {
  const p = purchases.find(x => x.status === 'owned' && x.item_key.startsWith('pet_'));
  return p ? SHOP.find(s => s.key === p.item_key) : undefined;
}

export function owns(purchases: Purchase[], key: string) {
  return purchases.some(p => p.status === 'owned' && p.item_key === key);
}
