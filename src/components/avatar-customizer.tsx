import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { MiniAvatar } from '@/components/mini-avatar';
import { Button } from '@/components/ui/button';
import { AVATAR_ACCESSORIES, HAIR_COLORS, HAIR_STYLES, OUTFITS, OUTFIT_COLORS, SKIN_TONES, type AvatarLook } from '@/lib/avatars';
import { saveCoupleAvatar } from '@/services/surprises';
import { VIP_COLLECTIONS, canWearVip } from '@/lib/vip';

function Swatches<K extends string>({ label, colors, value, onChange }: { label: string; colors: Record<K, string>; value: K; onChange: (k: K) => void }) {
  return <fieldset className="space-y-2"><legend className="text-sm">{label}</legend><div className="flex flex-wrap gap-2">
    {(Object.keys(colors) as K[]).map(k => <button key={k} type="button" aria-label={`${label} ${k}`} aria-pressed={value === k} onClick={() => onChange(k)}
      className={`size-9 rounded-full border-2 transition ${value === k ? 'border-primary scale-110' : 'border-border'}`} style={{ background: colors[k] }} />)}</div></fieldset>;
}
function Options<K extends string>({ label, items, value, onChange }: { label: string; items: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  return <fieldset className="space-y-2"><legend className="text-sm">{label}</legend><div className="flex flex-wrap gap-2">
    {items.map(i => <Button key={i.key} type="button" size="sm" variant={value === i.key ? 'default' : 'outline'} aria-pressed={value === i.key} onClick={() => onChange(i.key)}>{i.label}</Button>)}</div></fieldset>;
}
export function AvatarCustomizer({ initial, rel, uid, name, vipMonths = 0 }: { initial: AvatarLook; rel: string; uid: string; name: string; vipMonths?: number }) {
  const qc = useQueryClient();
  const [look, setLook] = useState(initial); const [busy, setBusy] = useState(false);
  const set = <K extends keyof AvatarLook>(k: K) => (v: AvatarLook[K]) => setLook(l => ({ ...l, [k]: v }));
  const locked = !canWearVip(look.accessory, vipMonths);
  async function save() {
    if (locked) { toast.error('Este item é de uma Coleção VIP que vocês ainda não desbloquearam.'); return; }
    setBusy(true);
    try { await saveCoupleAvatar(rel, uid, look); await qc.invalidateQueries({ queryKey: ['couple-avatars', rel] }); toast.success('Seu avatar foi salvo.'); }
    catch (e) { const m = (e as Error).message; toast.error(m.includes('vip_locked') ? 'Este item é de uma Coleção VIP que vocês ainda não desbloquearam.' : m); } finally { setBusy(false); }
  }
  return <div className="grid gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
    <div className="flex flex-col items-center gap-2"><div className="robot-bob"><MiniAvatar look={look} title={`Prévia do avatar de ${name}`} className="h-64 w-40" /></div><p className="font-semibold">{name}</p></div>
    <div className="space-y-4">
      <Swatches label="Tom de pele" colors={SKIN_TONES} value={look.skin} onChange={set('skin')} />
      <Options label="Cabelo" items={HAIR_STYLES} value={look.hair} onChange={set('hair')} />
      <Swatches label="Cor do cabelo" colors={HAIR_COLORS} value={look.hair_color} onChange={set('hair_color')} />
      <Options label="Roupa" items={OUTFITS} value={look.outfit} onChange={set('outfit')} />
      <Swatches label="Cor da roupa" colors={OUTFIT_COLORS} value={look.outfit_color} onChange={set('outfit_color')} />
      <Options label="Acessório" items={AVATAR_ACCESSORIES} value={look.accessory} onChange={set('accessory')} />
      <fieldset className="space-y-2" data-testid="vip-collections"><legend className="text-sm">👑 Coleções VIP <span className="text-muted-foreground">· provador: experimente à vontade</span></legend>
        <div className="flex flex-wrap gap-2">{VIP_COLLECTIONS.map(c => { const open = vipMonths >= c.tier; return <Button key={c.key} type="button" size="sm" variant={look.accessory === c.key ? 'default' : 'outline'} aria-pressed={look.accessory === c.key} onClick={() => set('accessory')(c.key)} title={open ? c.name : `${c.name}: libera com ${c.tier} ${c.tier > 1 ? 'meses' : 'mês'} de VIP`}>{c.emoji} {c.item}{!open && ' 🔒'}</Button>; })}</div>
        <p className="form-note">{vipMonths ? `Vocês são Casal VIP há ${vipMonths} ${vipMonths > 1 ? 'meses' : 'mês'}: a cada mês seguido, uma nova coleção.` : 'Experimente as peças. Para usar, vocês precisam ser Casal VIP: cada mês seguido libera uma nova coleção.'}</p>
        {locked && <p className="form-note text-destructive">Esta peça é só para experimentar: ela libera com {VIP_COLLECTIONS.find(c => c.key === look.accessory)?.tier} meses seguidos de VIP.</p>}
      </fieldset>
      <div className="flex justify-end"><Button disabled={busy || locked} onClick={() => void save()}>{busy ? <LoaderCircle className="animate-spin" /> : <Check />}Salvar meu avatar</Button></div>
    </div>
  </div>;
}
