/** WhatsApp notices: the text and the link carry only an opaque id, never a title, instruction, hint or objective. */
export const APP_URL = 'https://connected-relationship.lovable.app';
export type ShareKind = 'step' | 'reveal';
export const SHARE_TEXT: Record<ShareKind, string> = {
  step: '🎁 Uma nova missão misteriosa está esperando por você!\n\nSeu amor preparou mais um desafio especial. Abra sua caixa e descubra o que está por vir. 🤫❤️',
  reveal: '✨ Chegou um momento muito especial!\n\nSeu amor tem algo para te mostrar. Abra o app e descubra. 🤫❤️',
};
export const shareLink = (kind: ShareKind, id: string) => `${APP_URL}/jornada-misteriosa?${kind === 'step' ? `caixa=${encodeURIComponent(id)}` : 'revelacao=1'}`;
export const shareMessage = (kind: ShareKind, id: string) => `${SHARE_TEXT[kind]}\n\n${shareLink(kind, id)}`;
/** Digits only, with Brazil's country code added to a local number; null when it cannot be a phone. */
export function waPhone(raw: string): string | null {
  const d = raw.replace(/\D/g, '').replace(/^0+/, '');
  if (d.length < 10 || d.length > 15) return null;
  return d.length <= 11 ? `55${d}` : d;
}
/** With a number it opens that chat; without one WhatsApp asks who should receive it. */
export const whatsappUrl = (phone: string, text: string) => `https://wa.me/${waPhone(phone) ?? ''}?text=${encodeURIComponent(text)}`;
