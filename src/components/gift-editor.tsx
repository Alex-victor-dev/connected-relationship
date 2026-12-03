import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Save, Trash2, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Robot } from '@/components/robot';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { prepareImage } from '@/lib/image';
import { REACTIONS, resolveReaction, resolveStyle, type GiftReaction, type RobotDef, type RobotStyle } from '@/lib/robots';
import { RobotCustomizer } from '@/components/robot-customizer';
import { BUCKET } from '@/services/surprises';
type Gift = { name: string; message: string; photo_path: string | null; photoUrl: string | null; reaction?: string | null } | undefined;
export function GiftEditor({ robot, gift, rel, uid, locked, style }: { robot: RobotDef; gift: Gift; rel: string; uid: string; locked: boolean; style?: RobotStyle | undefined }) {
  const look = resolveStyle(robot, style);
  const qc = useQueryClient();
  const [name, setName] = useState(gift?.name ?? '');
  const [message, setMessage] = useState(gift?.message ?? '');
  const [reaction, setReaction] = useState<GiftReaction>(resolveReaction(gift?.reaction));
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ['surprise-gifts', rel, uid] });
  async function save(photoPath = gift?.photo_path ?? null) {
    setBusy(true);
    try {
      const { error } = await supabase.from('surprise_gifts').upsert({ relationship_id: rel, owner_id: uid, slot: robot.slot, name: name.trim(), message: message.trim(), photo_path: photoPath, reaction });
      if (error) throw error;
      await refresh(); toast.success(`Presente do ${look.name} salvo.`);
    } catch (e) { toast.error((e as { message?: string }).message ?? 'Não foi possível salvar.'); }
    finally { setBusy(false); }
  }
  async function upload(f: File) {
    setBusy(true);
    try {
      const img = await prepareImage(f);
      const path = `${rel}/${uid}/${robot.slot}-${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, img, { contentType: img.type });
      if (error) throw error;
      const old = gift?.photo_path;
      setBusy(false);
      await save(path);
      if (old) await supabase.storage.from(BUCKET).remove([old]);
    } catch (e) { toast.error((e as { message?: string }).message ?? 'Não foi possível enviar a foto.'); setBusy(false); }
  }
  async function clear() {
    setBusy(true);
    const { error } = await supabase.from('surprise_gifts').delete().eq('relationship_id', rel).eq('owner_id', uid).eq('slot', robot.slot);
    if (!error && gift?.photo_path) await supabase.storage.from(BUCKET).remove([gift.photo_path]);
    setBusy(false);
    if (error) toast.error(error.message); else { setName(''); setMessage(''); await refresh(); toast.success('Presente removido.'); }
  }
  const ready = !!gift?.name && !!gift.photo_path;
  return <article className="gift-card">
    <div className="flex items-center gap-3"><div className={`robot-${robot.key}`}><Robot slot={robot.slot} skin={look.skin} accessory={look.accessory} className="h-16 w-14" /></div><div className="min-w-0 flex-1"><h3 className="truncate font-semibold">{look.name}</h3><p className="text-xs text-muted-foreground">Robô {robot.label} · {ready ? 'Pronto para trocar' : 'Falta nome e foto'}</p></div><RobotCustomizer robot={robot} style={style} rel={rel} uid={uid} /></div>
    {gift?.photoUrl ? <img src={gift.photoUrl} alt={`Foto do presente ${gift.name}`} className="gift-photo" /> : null}
    <Input aria-label={`Nome do presente do ${robot.name}`} placeholder="Nome do presente" value={name} maxLength={80} disabled={locked || busy} onChange={e => setName(e.target.value)} />
    <Textarea aria-label={`Mensagem do ${robot.name}`} placeholder="Mensagem carinhosa (opcional)" value={message} maxLength={600} rows={2} disabled={locked || busy} onChange={e => setMessage(e.target.value)} />
    <fieldset className="reaction-picker" disabled={locked || busy}><legend className="text-xs text-muted-foreground">Reação do robô ao abrir</legend>
      <div className="flex flex-wrap gap-1.5">{REACTIONS.map(r => <button key={r.key} type="button" aria-pressed={reaction === r.key} className="reaction-chip" onClick={() => setReaction(r.key)}><span aria-hidden="true">{r.emoji}</span>{r.label}</button>)}</div>
    </fieldset>
    <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ''; }} />
    <div className="flex flex-wrap gap-2">
      <Button size="sm" disabled={locked || busy || !name.trim()} onClick={() => void save()}>{busy ? <LoaderCircle className="animate-spin" /> : <Save />}Salvar</Button>
      <Button size="sm" variant="outline" disabled={locked || busy || !name.trim()} onClick={() => file.current?.click()}><ImagePlus />{gift?.photo_path ? 'Trocar foto' : 'Foto'}</Button>
      {gift && <Button size="sm" variant="ghost" aria-label={`Remover presente do ${robot.name}`} disabled={locked || busy} onClick={() => void clear()}><Trash2 /></Button>}
    </div>
  </article>;
}
