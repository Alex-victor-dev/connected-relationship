import { useQuery } from '@tanstack/react-query';
import { signedUrlsQuery, type MediaRef } from './services';
export function MediaGrid({ items }: { items: MediaRef[] }) {
  const urls = useQuery({ ...signedUrlsQuery(items.map(i => i.path)), enabled: items.length > 0 });
  if (!items.length) return null;
  return <div className="grid grid-cols-3 gap-2">{items.map(i => { const u = urls.data?.[i.path]; return <div key={i.path} className="aspect-square overflow-hidden rounded-lg bg-muted">
    {u && (i.type === 'video' ? <video src={u} controls preload="metadata" className="h-full w-full object-cover" />
      : <a href={u} target="_blank" rel="noreferrer"><img src={u} alt="Foto" loading="lazy" className="h-full w-full object-cover" /></a>)}
  </div>; })}</div>;
}
export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`rounded-full border px-3 py-1.5 text-sm ${active ? 'border-primary bg-primary text-primary-foreground' : 'bg-card'}`}>{children}</button>;
}
export function FilePick({ label, files, onChange }: { label: string; files: File[]; onChange: (f: File[]) => void }) {
  return <label className="block text-sm"><span className="mb-1 block font-medium">{label}</span>
    <input type="file" accept="image/*,video/*" multiple className="block w-full text-sm" onChange={e => onChange(Array.from(e.target.files ?? []))} />
    {files.length > 0 && <span className="form-note">{files.length} arquivo(s) escolhido(s)</span>}</label>;
}
