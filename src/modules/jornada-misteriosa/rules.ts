/** Pure rules of the Jornada Misteriosa. The server enforces the same rules; this file drives what the screens offer. */
export type StepStatus = 'DRAFT' | 'HIDDEN' | 'SCHEDULED' | 'AVAILABLE' | 'REVEALED' | 'IN_PROGRESS' | 'PENDING_APPROVAL' | 'COMPLETED' | 'DEFERRED' | 'DECLINED' | 'CANCELLED';
export type JourneyStatus = 'active' | 'paused' | 'completed' | 'cancelled';
export type OrganizerOp = 'release' | 'schedule' | 'defer' | 'cancel' | 'approve' | 'reject' | 'reopen' | 'up' | 'down' | 'edit' | 'hint';
/** States whose content the participant has never seen. */
export const SECRET: readonly StepStatus[] = ['DRAFT', 'HIDDEN', 'SCHEDULED', 'DEFERRED'];
export const OPENED: readonly StepStatus[] = ['REVEALED', 'IN_PROGRESS', 'PENDING_APPROVAL', 'COMPLETED', 'DECLINED'];
export const STATUS_LABEL: Record<StepStatus, string> = {
  DRAFT: 'Rascunho', HIDDEN: 'Guardada', SCHEDULED: 'Programada', AVAILABLE: 'Caixa enviada', REVEALED: 'Aberta', IN_PROGRESS: 'Em andamento',
  PENDING_APPROVAL: 'Aguardando sua aprovação', COMPLETED: 'Concluída', DEFERRED: 'Adiada', DECLINED: 'Recusada', CANCELLED: 'Cancelada',
};
export function organizerOps(status: StepStatus, journey: JourneyStatus): OrganizerOp[] {
  if (journey !== 'active' && journey !== 'paused') return [];
  if (SECRET.includes(status)) {
    const ops: OrganizerOp[] = ['edit', 'schedule', 'up', 'down', 'cancel', 'hint'];
    if (journey === 'active') ops.unshift('release');
    if (status === 'SCHEDULED' || status === 'HIDDEN') ops.push('defer');
    return ops;
  }
  if (status === 'AVAILABLE') return ['cancel', 'hint'];
  if (status === 'REVEALED' || status === 'IN_PROGRESS') return ['hint'];
  if (status === 'PENDING_APPROVAL') return ['approve', 'reject', 'hint'];
  if (status === 'DECLINED') return ['reopen'];
  return [];
}
/** What the participant receives for a step: nothing, only a countdown, a closed box, or the content. */
export function participantSees(status: StepStatus, showCountdown: boolean, journey: JourneyStatus): 'nothing' | 'countdown' | 'box' | 'content' {
  if (journey === 'cancelled') return 'nothing';
  if (OPENED.includes(status)) return 'content';
  if (status === 'AVAILABLE') return 'box';
  if (status === 'SCHEDULED' && showCountdown && journey === 'active') return 'countdown';
  return 'nothing';
}
/** A declined step that was already opened goes back to opened, never to a secret state. */
export function reopenTarget(wasRevealed: boolean): StepStatus { return wasRevealed ? 'REVEALED' : 'AVAILABLE'; }
export function countdown(targetIso: string, nowMs: number): { done: boolean; text: string } {
  const left = Math.floor((new Date(targetIso).getTime() - nowMs) / 1000);
  if (!(left > 0)) return { done: true, text: '00:00:00' };
  const d = Math.floor(left / 86400), h = Math.floor((left % 86400) / 3600), m = Math.floor((left % 3600) / 60), s = left % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return { done: false, text: `${d > 0 ? `${d}d ` : ''}${pad(h)}:${pad(m)}:${pad(s)}` };
}
export type DelayUnit = 'min' | 'h' | 'd';
const UNIT_MS: Record<DelayUnit, number> = { min: 60_000, h: 3_600_000, d: 86_400_000 };
export function delayToIso(amount: number, unit: DelayUnit, nowMs: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return new Date(nowMs + amount * UNIT_MS[unit]).toISOString();
}
export const OBJECTIVES = [
  { key: 'engagement', label: '💍 Pedido de noivado' }, { key: 'dating', label: '💘 Pedido de namoro' }, { key: 'trip', label: '✈️ Viagem romântica' },
  { key: 'gift', label: '🎁 Presente surpresa' }, { key: 'birthday', label: '🎂 Aniversário' }, { key: 'date', label: '🌙 Encontro especial' },
  { key: 'anniversary', label: '🥂 Bodas' }, { key: 'custom', label: '✨ Personalizada' },
] as const;
export type Stage = 'namorados' | 'noivos' | 'casados';
export const STAGES: { key: Stage; emoji: string; title: string; text: string }[] = [
  { key: 'namorados', emoji: '💑', title: 'Namorados', text: 'Conhecer, fortalecer a conexão e construir confiança.' },
  { key: 'noivos', emoji: '💍', title: 'Noivos', text: 'Transformar sonhos em projetos e preparar o casamento.' },
  { key: 'casados', emoji: '💒', title: 'Casados', text: 'Construir uma vida compartilhada.' },
];
/** The journey ends at "casados": family planning is optional and never a required stage. */
export function nextStage(stage: Stage): Stage | null { return stage === 'namorados' ? 'noivos' : stage === 'noivos' ? 'casados' : null; }
export const MEMORY_CATEGORIES = [
  { key: 'dating', label: '💘 Namoro' }, { key: 'engagement', label: '💍 Noivado' }, { key: 'wedding', label: '💒 Casamento' }, { key: 'trip', label: '✈️ Viagem' },
  { key: 'mystery_journey', label: '🎁 Experiência misteriosa' }, { key: 'birthday', label: '🎂 Aniversário' }, { key: 'anniversary', label: '🥂 Bodas' }, { key: 'custom', label: '✨ Memória' },
] as const;

/** Which Jornada screen a couple gets. Starting a new experience needs an active Casal VIP; one already started keeps working. */
export type JourneyAccess = 'full' | 'continue' | 'history' | 'showcase';
export function journeyAccess(vip: boolean, hasLive: boolean, hasPast: boolean): JourneyAccess {
  if (vip) return 'full';
  if (hasLive) return 'continue';
  return hasPast ? 'history' : 'showcase';
}
