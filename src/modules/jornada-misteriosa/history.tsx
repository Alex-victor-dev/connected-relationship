import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useRelationship } from '@/components/relationship-context';
import { Empty, Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Chip, FilePick, MediaGrid } from './media';
import { MEMORY_CATEGORIES } from './rules';
import { addMemoryMedia, createMemory, deleteMemory, memoriesQuery } from './services';

/** Nossa História: the couple's permanent timeline. Memories may be older than the app itself. */
export function HistoryPage() {
  const data = useRelationship();
  const rel = data.relationship?.id ?? ''; const uid = data.profile.id;
  const qc = useQueryClient();
  const q = useQuery({ ...memoriesQuery(rel), enabled: !!rel });
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState(''); const [date, setDate] = useState(''); const [cat, setCat] = useState<string>('dating');
  const [place, setPlace] = useState(''); const [text, setText] = useState(''); const [files, setFiles] = useState<File[]>([]);
  if (!rel) return <Empty title="Nossa História" description="Conecte seu par para guardar as memórias de vocês." />;
  const run = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); toast.success(ok); return true; } catch (e) { toast.error((e as Error).message); return false; } finally { setBusy(false); await qc.invalidateQueries({ queryKey: ['memories'] }); } };
  const save = async () => { if (await run(() => createMemory(rel, uid, { title: title.trim(), description: text.trim(), memory_date: date, category: cat, location: place.trim() }, files), 'Memória guardada.')) { setOpen(false); setTitle(''); setDate(''); setPlace(''); setText(''); setFiles([]); } };
  return <div className="space-y-6" data-testid="history-page">
    <Link to="/universo" className="form-note inline-flex items-center gap-1"><ArrowLeft size={14} />Nosso Universo</Link>
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
      <div className="min-w-0"><p className="text-xs uppercase tracking-widest text-primary">Nossa História</p><h1 className="text-2xl font-semibold">A linha do tempo de vocês</h1></div>
      {!open && <Button className="shrink-0" onClick={() => setOpen(true)}><Plus />Memória</Button>}
    </div>
    {open && <form className="space-y-3 rounded-2xl border bg-card p-4" data-testid="memory-form" onSubmit={e => { e.preventDefault(); void save(); }}>
      <label className="block text-sm"><span className="mb-1 block font-medium">Título</span><Input value={title} maxLength={140} placeholder="Ex.: O dia do pedido de namoro" onChange={e => setTitle(e.target.value)} /></label>
      <label className="block text-sm"><span className="mb-1 block font-medium">Quando aconteceu (pode ser antes do app)</span><Input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
      <div className="flex flex-wrap gap-2">{MEMORY_CATEGORIES.filter(c => c.key !== 'mystery_journey').map(c => <Chip key={c.key} active={cat === c.key} onClick={() => setCat(c.key)}>{c.label}</Chip>)}</div>
      <label className="block text-sm"><span className="mb-1 block font-medium">Lugar (opcional)</span><Input value={place} maxLength={140} onChange={e => setPlace(e.target.value)} /></label>
      <label className="block text-sm"><span className="mb-1 block font-medium">Descrição (opcional)</span><Textarea value={text} maxLength={4000} rows={3} onChange={e => setText(e.target.value)} /></label>
      <FilePick label="Fotos e vídeos" files={files} onChange={setFiles} />
      <div className="flex gap-2"><Button type="submit" disabled={busy || !title.trim() || !date}>{busy ? 'Guardando…' : 'Guardar memória'}</Button><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Fechar</Button></div>
    </form>}
    {q.isPending ? <Loading /> : (q.data ?? []).length === 0 ? <Empty title="Nenhuma memória ainda" description="Comece pelas fotos antigas do namoro: toda história tem um começo." />
      : <ol className="space-y-4 border-l-2 border-primary/40 pl-4">{(q.data ?? []).map(m => { const media = [...m.couple_memory_media].sort((a, b) => a.position - b.position);
        return <li key={m.id} className="space-y-2 rounded-2xl border bg-card p-4" data-testid="memory">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <div className="min-w-0"><p className="form-note">{new Date(`${m.memory_date}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })} · {MEMORY_CATEGORIES.find(c => c.key === m.category)?.label}{m.location ? ` · ${m.location}` : ''}</p>
              <h2 className="font-semibold">{m.title}</h2></div>
            {m.author_id === uid && <Button size="icon" variant="ghost" aria-label="Apagar memória" disabled={busy} onClick={() => { if (window.confirm('Apagar esta memória?')) void run(() => deleteMemory(m.id), 'Memória apagada.'); }}><Trash2 /></Button>}
          </div>
          {m.description && <p className="whitespace-pre-line text-sm">{m.description}</p>}
          <MediaGrid items={media.map(x => ({ path: x.path, type: x.media_type as 'photo' | 'video' }))} />
          <label className="inline-block cursor-pointer text-sm underline">Adicionar fotos
            <input type="file" accept="image/*,video/*" multiple className="sr-only" disabled={busy} onChange={e => { const f = Array.from(e.target.files ?? []); e.target.value = ''; if (f.length) void run(() => addMemoryMedia(rel, uid, m.id, f, media.length), 'Fotos adicionadas.'); }} /></label>
        </li>; })}</ol>}
  </div>;
}
