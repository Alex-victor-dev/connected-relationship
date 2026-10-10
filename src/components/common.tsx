import type { ReactNode } from 'react';
import { Heart, LoaderCircle, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
export function Brand() { return <div className="brand"><span className="brand-mark"><Heart size={21} /></span><span>Nosso<span className="brand-second">Relacionamento</span></span></div>; }
export function PageTitle({ eyebrow = 'CRESCER, JUNTOS', title, description, children }: { eyebrow?: string; title: string; description: string; children?: ReactNode }) { return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div><div className="heading-actions">{children}</div></div>; }
export function Empty({ title, description, children }: { title: string; description: string; children?: ReactNode }) { return <div className="empty-state"><span className="empty-icon"><Heart size={25}/></span><h3>{title}</h3><p>{description}</p>{children}</div>; }
export function Loading() { return <div className="loading-state"><LoaderCircle className="animate-spin"/><span>Preparando seu espaço…</span></div>; }
export function Modal({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (open:boolean)=>void; title:string; description:string; children:ReactNode }) { return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="app-dialog"><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>{children}</DialogContent></Dialog>; }
export function Field({ label, children }: { label:string; children:ReactNode }) { return <label className="field"><span>{label}</span>{children}</label>; }
export function useSave() { const qc = useQueryClient(); return async (operation: () => PromiseLike<{error: {message:string}|null}>, message = 'Salvo com sucesso.') => { try { const result = await operation(); if (result.error) throw result.error; await qc.invalidateQueries({queryKey:['relationship']}); toast.success(message); return true; } catch (error) { toast.error(error instanceof Error ? error.message : (error as {message?:string})?.message ?? 'Não foi possível salvar. Tente novamente.'); return false; } }; }
export function NewButton({ children, onClick }: { children:ReactNode; onClick:()=>void }) { return <Button onClick={onClick}><Plus/>{children}</Button>; }