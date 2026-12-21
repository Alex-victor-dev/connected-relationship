import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { JourneyStatus, StepStatus } from './rules';

const BUCKET = 'journey-media';
export type MediaRef = { path: string; type: 'photo' | 'video' };
export type PStep = {
  id: string; status: StepStatus; scheduled_for?: string; released_at?: string; completed_at?: string | null; title?: string; instruction?: string;
  completion_type?: 'confirm' | 'photo' | 'text'; requires_approval?: boolean; completion_message?: string;
  hints?: { id: string; revealed: boolean; body: string | null }[]; attachments?: MediaRef[];
  submissions?: { id: string; body: string; path: string | null; type: 'photo' | 'video'; status: string }[];
};
export type PJourney = { id: string; status: JourneyStatus; steps: PStep[]; revelation: null | { title: string; message: string; revealed_at: string; media: MediaRef[] } };
export type StepInput = {
  title: string; instruction: string; completion_type: 'confirm' | 'photo' | 'text'; requires_approval: boolean;
  release_type: 'immediate' | 'manual' | 'scheduled' | 'after_previous'; scheduled_for: string | null; show_countdown: boolean;
  completion_message: string; hints?: string[]; send: boolean;
};
const MSG: Record<string, string> = {
  no_partner: 'Conecte seu par primeiro.', journey_active: 'Você já tem uma experiência em andamento.', journey_closed: 'Essa experiência já foi encerrada.',
  journey_paused: 'A experiência está pausada.', invalid_step: 'Confira o título, a instrução e as dicas.', invalid_schedule: 'Escolha quando a missão será liberada.',
  step_locked: 'Essa missão já foi aberta e não pode mais ser alterada.', invalid_transition: 'Essa ação não está disponível agora.', invalid_dependency: 'A ordem das missões ficou inconsistente.',
  photo_required: 'Envie pelo menos uma foto para concluir.', text_required: 'Escreva sua resposta para concluir.', invalid_file: 'Não foi possível usar esse arquivo.',
  too_many_files: 'Limite de arquivos atingido.', reveal_incomplete: 'Escreva o título da Grande Revelação.', already_revealed: 'A Grande Revelação já foi liberada.',
  invalid_stage: 'Essa etapa não está disponível agora.', stage_pending: 'Já existe um pedido esperando confirmação.', invalid_journey: 'Confira o nome e o objetivo.',
  vip_required: 'Criar novas experiências é um benefício do Casal VIP.',
  not_allowed: 'Essa ação não está disponível para você.',
};
function friendly(e: { message: string }) { const k = Object.keys(MSG).find(x => e.message.includes(x)); return new Error((k && MSG[k]) || 'Algo deu errado. Tente de novo.'); }
async function call<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> { const { data, error } = await p; if (error) throw friendly(error); return data; }
const nil = null as unknown as string; // PostgREST needs every argument; SQL treats null as "not informed"

export const organizerQuery = (rel: string, uid: string) => ({
  queryKey: ['journey-org', rel, uid],
  queryFn: async () => {
    const list = await call(supabase.from('mystery_journeys').select('*').eq('relationship_id', rel).eq('organizer_id', uid).order('created_at', { ascending: false }).limit(10)) ?? [];
    const journey = list.find(j => j.status === 'active' || j.status === 'paused') ?? list.find(j => j.status === 'completed') ?? null;
    if (!journey) return { journey: null, steps: [], hints: [], attachments: [], submissions: [] };
    const [steps, hints, attachments, submissions] = await Promise.all([
      call(supabase.from('mystery_journey_steps').select('*').eq('journey_id', journey.id).order('position')),
      call(supabase.from('mystery_journey_step_hints').select('*').eq('journey_id', journey.id).order('position')),
      call(supabase.from('mystery_journey_step_attachments').select('*').eq('journey_id', journey.id).order('position')),
      call(supabase.from('mystery_journey_step_submissions').select('*').eq('journey_id', journey.id).order('created_at')),
    ]);
    return { journey, steps: steps ?? [], hints: hints ?? [], attachments: attachments ?? [], submissions: submissions ?? [] };
  },
  refetchInterval: 15_000,
});
export const participantQuery = (rel: string) => ({
  queryKey: ['journey-view', rel],
  queryFn: async () => (await call(supabase.rpc('journey_participant_view', { _rel: rel }))) as unknown as PJourney[],
  refetchInterval: 15_000,
});
export const createJourney = (rel: string, title: string, objective: string) => call(supabase.rpc('create_mystery_journey', { _rel: rel, _title: title, _objective: objective }));
export const saveStep = (journey: string, step: string | null, data: StepInput) => call(supabase.rpc('save_journey_step', { _journey: journey, _step: step ?? nil, _data: data as unknown as Json }));
export const stepAction = (step: string, op: string, at?: string) => call(supabase.rpc('journey_step_action', { _step: step, _op: op, ...(at ? { _at: at } : {}) }));
export const addHint = (step: string, body: string) => call(supabase.rpc('add_journey_hint', { _step: step, _body: body }));
export const journeyAction = (journey: string, op: string, extra: { title?: string; message?: string; releaseOverdue?: boolean } = {}) =>
  call(supabase.rpc('journey_action', { _journey: journey, _op: op, _title: extra.title ?? '', _message: extra.message ?? '', _release_overdue: extra.releaseOverdue ?? false }));
export const participantAction = (step: string, op: 'reveal' | 'hint' | 'complete' | 'decline', extra: { body?: string; paths?: string[]; hint?: string } = {}) =>
  call(supabase.rpc('journey_participant_action', { _step: step, _op: op, _body: extra.body ?? '', _paths: extra.paths ?? [], ...(extra.hint ? { _hint: extra.hint } : {}) }));

export async function uploadMedia(prefix: string, file: File): Promise<MediaRef> {
  if (file.size > 50 * 1024 * 1024) throw new Error('Cada arquivo pode ter até 50 MB.');
  if (!/^(image|video)\//.test(file.type)) throw new Error('Envie apenas fotos ou vídeos.');
  const video = file.type.startsWith('video/');
  const ext = (file.name.split('.').pop() ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || (video ? 'mp4' : 'jpg');
  const path = `${prefix}/${crypto.randomUUID()}.${video && !/^(mp4|mov|webm|m4v)$/.test(ext) ? 'mp4' : ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error('Não foi possível enviar o arquivo.');
  return { path, type: video ? 'video' : 'photo' };
}
/** Organizer-only files: stay secret until their mission is opened (or, with no step, until the Grande Revelação). */
export async function attachSecret(rel: string, journey: string, step: string | null, files: File[]) {
  for (const f of files) {
    const m = await uploadMedia(`${rel}/secret/${journey}`, f);
    await call(supabase.rpc('add_journey_attachment', { _journey: journey, _step: step ?? nil, _path: m.path, _type: m.type }));
  }
}
export const uploadSubmission = (rel: string, journey: string, uid: string, file: File) => uploadMedia(`${rel}/sub/${journey}/${uid}`, file);
export const signedUrlsQuery = (paths: string[]) => ({
  queryKey: ['journey-media', paths.join('|')],
  queryFn: async () => {
    const out: Record<string, string> = {};
    if (!paths.length) return out;
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
    for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
    return out;
  },
  staleTime: 30 * 60_000,
});

// ---- Nossa Jornada ----
export const stageQuery = (rel: string) => ({
  queryKey: ['stage-requests', rel],
  queryFn: async () => {
    const [r, reqs] = await Promise.all([
      call(supabase.from('relationships').select('stage,stage_changed_at').eq('id', rel).single()),
      call(supabase.from('relationship_stage_requests').select('*').eq('relationship_id', rel).order('created_at', { ascending: false }).limit(10)),
    ]);
    return { stage: r?.stage ?? 'namorados', changedAt: r?.stage_changed_at ?? null, pending: (reqs ?? []).find(x => x.status === 'pending') ?? null };
  },
  refetchInterval: 15_000,
});
export const requestStage = (rel: string, stage: string, date: string, journey?: string) =>
  call(supabase.rpc('request_relationship_stage', { _rel: rel, _stage: stage, _date: date, ...(journey ? { _journey: journey } : {}) }));
export const answerStage = (id: string, accept: boolean) => call(supabase.rpc('answer_relationship_stage', { _id: id, _accept: accept }));

// ---- Nossa História ----
export const memoriesQuery = (rel: string) => ({
  queryKey: ['memories', rel],
  queryFn: async () => (await call(supabase.from('couple_memories').select('*, couple_memory_media(*)').eq('relationship_id', rel).order('memory_date', { ascending: false }).order('created_at', { ascending: false }).limit(200))) ?? [],
});
export async function addMemoryMedia(rel: string, uid: string, memory: string, files: File[], start: number) {
  let i = start;
  for (const f of files) {
    const m = await uploadMedia(`${rel}/memories/${uid}`, f);
    await call(supabase.from('couple_memory_media').insert({ memory_id: memory, relationship_id: rel, created_by: uid, path: m.path, media_type: m.type, position: i, is_cover: i === 0 }));
    i += 1;
  }
}
export async function createMemory(rel: string, uid: string, m: { title: string; description: string; memory_date: string; category: string; location: string }, files: File[]) {
  const row = await call(supabase.from('couple_memories').insert({ relationship_id: rel, author_id: uid, ...m }).select('id').single());
  if (!row) throw new Error('Algo deu errado. Tente de novo.');
  await addMemoryMedia(rel, uid, row.id, files, 0);
}
export const deleteMemory = (id: string) => call(supabase.from('couple_memories').delete().eq('id', id));

/** Data-free doorbell: the server rings this person's private topic and the screens refetch what they are allowed to read. */
export function useJourneyBell(uid: string) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!uid) return;
    const ring = () => { for (const k of ['journey-org', 'journey-view', 'stage-requests', 'memories']) void qc.invalidateQueries({ queryKey: [k] }); };
    const ch = supabase.channel(`journey:${uid}`, { config: { private: true } }).on('broadcast', { event: 'changed' }, ring).subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [uid, qc]);
}
