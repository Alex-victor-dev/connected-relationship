import { supabase } from '@/integrations/supabase/client';
export const mysteryGamesQuery = (rel: string) => ({
  queryKey: ['mystery-games', rel],
  queryFn: async () => {
    const { data, error } = await supabase.from('mystery_games').select('*').eq('relationship_id', rel).order('created_at', { ascending: false }).limit(30);
    if (error) throw error;
    return data ?? [];
  },
  refetchInterval: 15_000,
});
export const mysteryGameQuery = (id: string) => ({
  queryKey: ['mystery-game', id],
  queryFn: async () => {
    const { data, error } = await supabase.from('mystery_games').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data;
  },
  refetchInterval: 10_000,
});
export const mysterySuggestionsQuery = (id: string) => ({
  queryKey: ['mystery-suggestions', id],
  queryFn: async () => {
    const { data, error } = await supabase.from('mystery_suggestions').select('id,name,created_at').eq('game_id', id).order('created_at');
    if (error) throw error;
    return data ?? [];
  },
});
const MSG: Record<string, string> = { limit_reached: 'Você já chegou à quantidade pedida.', incomplete: 'Faltam sugestões para enviar.', no_partner: 'Conecte seu par primeiro.', not_allowed: 'Essa ação não está disponível agora.', invalid_boxes: 'Cada sugestão precisa estar em uma caixa.', duplicate_suggestion: 'Essa sugestão já foi adicionada.', game_active: 'Já existe uma brincadeira em andamento. Termine ou cancele antes.' };
function friendly(e: { message: string }) { const k = Object.keys(MSG).find(x => e.message.includes(x)); return new Error(k ? MSG[k] : 'Algo deu errado. Tente de novo.'); }
export async function createMysteryGame(rel: string, question: string, emoji: string, target: number) {
  const { data, error } = await supabase.rpc('create_mystery_game', { _rel: rel, _question: question, _emoji: emoji, _target: target });
  if (error) throw friendly(error);
  return data as string;
}
export async function mysteryAction(id: string, op: 'submit' | 'cancel') {
  const { error } = await supabase.rpc('mystery_game_action', { _id: id, _op: op });
  if (error) throw friendly(error);
}
export async function addSuggestion(game: string, author: string, name: string) {
  const { error } = await supabase.from('mystery_suggestions').insert({ game_id: game, author_id: author, name: name.trim() });
  if (error) throw friendly(error);
}
export async function editSuggestion(id: string, name: string) {
  const { error } = await supabase.from('mystery_suggestions').update({ name: name.trim() }).eq('id', id);
  if (error) throw friendly(error);
}
export async function deleteSuggestion(id: string) {
  const { error } = await supabase.from('mystery_suggestions').delete().eq('id', id);
  if (error) throw friendly(error);
}
export const mysteryBoxesQuery = (id: string) => ({
  queryKey: ['mystery-boxes', id],
  queryFn: async () => {
    const { data, error } = await supabase.from('mystery_boxes').select('box,suggestion_id').eq('game_id', id).order('box');
    if (error) throw error;
    return data ?? [];
  },
});
export async function sendMysteryBoxes(id: string, order: string[]) {
  const { error } = await supabase.rpc('send_mystery_boxes', { _id: id, _order: order });
  if (error) throw friendly(error);
}
export async function chooseMysteryBox(id: string, box: number) {
  const { error } = await supabase.rpc('choose_mystery_box', { _id: id, _box: box });
  if (error) throw friendly(error);
}
export async function mysteryResult(id: string, op: 'reveal' | 'done') {
  const { error } = await supabase.rpc('mystery_result_action', { _id: id, _op: op });
  if (error) throw friendly(error);
}
