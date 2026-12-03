import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Palette, LoaderCircle, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Robot } from '@/components/robot';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ACCESSORIES, SKINS, resolveStyle, type RobotDef, type RobotStyle } from '@/lib/robots';
import { saveRobotStyle } from '@/services/surprises';

export function RobotCustomizer({ robot, style, rel, uid }: { robot: RobotDef; style?: RobotStyle | undefined; rel: string; uid: string }) {
  const qc = useQueryClient();
  const current = resolveStyle(robot, style);
  const [open, setOpen] = useState(false);
  const [nickname, setNickname] = useState(style?.nickname ?? '');
  const [skin, setSkin] = useState(current.skin);
  const [accessory, setAccessory] = useState(current.accessory);
  const [busy, setBusy] = useState(false);
  const preview = resolveStyle(robot, { nickname, skin, accessory });
  async function save() {
    setBusy(true);
    try {
      await saveRobotStyle(rel, uid, robot.slot, { nickname, skin, accessory });
      await qc.invalidateQueries({ queryKey: ['robot-styles', rel] });
      toast.success(`${preview.name} foi personalizado.`); setOpen(false);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={o => { setOpen(o); if (o) { setNickname(style?.nickname ?? ''); setSkin(current.skin); setAccessory(current.accessory); } }}>
    <DialogTrigger asChild><Button size="sm" variant="secondary" aria-label={`Personalizar ${current.name}`}><Palette />Personalizar</Button></DialogTrigger>
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader><DialogTitle>Personalizar robô</DialogTitle><DialogDescription>Escolha o nome, o visual e um acessório. Seu par vê o robô assim durante a troca.</DialogDescription></DialogHeader>
      <div className={`robot-${robot.key} robot-bob mx-auto w-fit`}><Robot slot={robot.slot} skin={skin} accessory={accessory} className="h-36 w-28" /></div>
      <p className="text-center font-semibold">{preview.name} <span className="text-xs font-normal text-muted-foreground">· Robô {robot.label}</span></p>
      <label className="block space-y-1 text-sm"><span>Nome do robô</span>
        <Input value={nickname} maxLength={24} placeholder={robot.name} onChange={e => setNickname(e.target.value)} /></label>
      <fieldset className="space-y-2"><legend className="text-sm">Visual</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{SKINS.map(s => <button key={s.key} type="button" title={s.hint} aria-pressed={skin === s.key} onClick={() => setSkin(s.key)}
          className={`relative flex flex-col items-center gap-1 rounded-lg border p-2 text-xs transition ${skin === s.key ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'}`}>
          <span className={`robot-${robot.key}`}><Robot slot={robot.slot} skin={s.key} accessory={accessory} className="h-12 w-10" /></span>{s.label}
          {skin === s.key && <Check size={12} className="absolute right-1 top-1 text-primary" />}</button>)}</div>
      </fieldset>
      <fieldset className="space-y-2"><legend className="text-sm">Acessório</legend>
        <div className="flex flex-wrap gap-2">{ACCESSORIES.map(a => <Button key={a.key} type="button" size="sm" variant={accessory === a.key ? 'default' : 'outline'} aria-pressed={accessory === a.key} onClick={() => setAccessory(a.key)}>{a.label}</Button>)}</div>
      </fieldset>
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
        <Button disabled={busy} onClick={() => void save()}>{busy ? <LoaderCircle className="animate-spin" /> : <Check />}Salvar robô</Button></div>
    </DialogContent>
  </Dialog>;
}
