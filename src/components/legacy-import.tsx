import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { DownloadCloud, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { importLegacyGifts } from '@/lib/legacy-import.functions';

export function LegacyImport({ rel, uid, locked }: { rel: string; uid: string; locked: boolean }) {
  const qc = useQueryClient();
  const run = useServerFn(importLegacyGifts);
  const [link, setLink] = useState('');
  const [overwrite, setOverwrite] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const r = await run({ data: { link, overwrite } });
      if (!r.ok) { toast.error(r.error); return; }
      await qc.invalidateQueries({ queryKey: ['surprise-gifts', rel, uid] });
      const parts = [`${r.imported} presente(s) recuperado(s)`];
      if (r.skipped) parts.push(`${r.skipped} mantido(s) porque você já tinha nessa cor`);
      if (r.photoFailed) parts.push(`${r.photoFailed} foto(s) não vieram — envie de novo`);
      toast.success(parts.join(' · ')); setLink('');
    } catch (err) { toast.error((err as Error).message || 'Não foi possível importar.'); }
    finally { setBusy(false); }
  }
  return <section className="analytics-section">
    <div className="section-top"><h2>Recuperar do app antigo</h2></div>
    <p className="text-sm text-muted-foreground">Cole o link de compartilhar da sua surpresa no Robôs da Surpresa. Os nomes, mensagens e fotos vão para os seus presentes secretos aqui.</p>
    <form onSubmit={e => void submit(e)} className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
      <Input aria-label="Link da surpresa antiga" placeholder="https://robot-gift-reveal.lovable.app/s/..." value={link} disabled={locked || busy} onChange={e => setLink(e.target.value)} />
      <Button type="submit" disabled={locked || busy || link.trim().length < 10}>{busy ? <LoaderCircle className="animate-spin" /> : <DownloadCloud />}Recuperar presentes</Button>
    </form>
    <label className="mt-3 flex items-center gap-2 text-sm"><Checkbox checked={overwrite} onCheckedChange={v => setOverwrite(v === true)} disabled={locked || busy} />Substituir presentes que já cadastrei aqui nas mesmas cores</label>
    {locked && <p className="form-note mt-2">Disponível quando não houver troca em andamento.</p>}
  </section>;
}
