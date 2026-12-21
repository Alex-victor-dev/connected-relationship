import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { shareMessage, waPhone, whatsappUrl, type ShareKind } from './share';

const PHONE_KEY = 'nr:partner-whatsapp';
const GREEN = 'inline-flex items-center justify-center gap-1 rounded-md bg-[#128C7E] px-3 py-2 text-sm font-medium text-white hover:bg-[#0e6f64]';
/** Manual notice only: nothing is sent until the organizer taps send inside WhatsApp. */
export function WhatsAppShare({ kind, id }: { kind: ShareKind; id: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() => shareMessage(kind, id));
  const [phone, setPhone] = useState('');
  useEffect(() => { setPhone(localStorage.getItem(PHONE_KEY) ?? ''); }, []);
  const savePhone = (v: string) => { setPhone(v); if (v.trim()) localStorage.setItem(PHONE_KEY, v); else localStorage.removeItem(PHONE_KEY); };
  if (!open) return <button type="button" className={GREEN} data-testid="wa-share" onClick={() => setOpen(true)}>💬 Avisar pelo WhatsApp</button>;
  return <div className="mt-2 w-full space-y-2 rounded-xl border bg-muted/50 p-3" data-testid="wa-share-panel">
    <label className="block text-sm"><span className="mb-1 block font-medium">Mensagem (pode editar)</span>
      <Textarea aria-label="Mensagem do WhatsApp" rows={7} value={text} maxLength={1000} onChange={e => setText(e.target.value)} /></label>
    <label className="block text-sm"><span className="mb-1 block font-medium">WhatsApp do seu amor (opcional)</span>
      <Input aria-label="WhatsApp do seu amor" type="tel" inputMode="tel" placeholder="(11) 91234-5678" value={phone} onChange={e => savePhone(e.target.value)} /></label>
    <p className="form-note">{waPhone(phone) ? 'O número fica guardado só neste aparelho.' : 'Sem número, você escolhe a conversa dentro do WhatsApp.'} A mensagem não mostra nada da missão.</p>
    <div className="flex flex-wrap gap-2">
      <a className={GREEN} href={whatsappUrl(phone, text)} target="_blank" rel="noopener noreferrer" data-testid="wa-open">Abrir o WhatsApp</a>
      <button type="button" className="rounded-md px-3 py-2 text-sm" onClick={() => setText(shareMessage(kind, id))}>Restaurar texto</button>
      <button type="button" className="rounded-md px-3 py-2 text-sm" onClick={() => setOpen(false)}>Fechar</button>
    </div>
  </div>;
}
