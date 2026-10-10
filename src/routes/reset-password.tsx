import { useEffect, useState, type FormEvent } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { Brand, Field } from '@/components/common';
import { Button } from '@/components/ui/button';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/reset-password')({ head:()=>pageHead('Redefinir senha','Recupere com segurança o acesso à sua conta.'), component:ResetPassword });
function ResetPassword() {
 const [recovery,setRecovery]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [done,setDone]=useState(false);const navigate=useNavigate();
 useEffect(()=>{ const hash = new URLSearchParams(window.location.hash.slice(1)); if(hash.get('type')==='recovery') setRecovery(true); else setError('Abra o link de recuperação enviado ao seu e-mail.'); },[]);
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError(''); const f=new FormData(e.currentTarget);const password=String(f.get('password'));if(password!==f.get('confirm')){setError('As senhas não coincidem.');setBusy(false);return;}const {error}=await supabase.auth.updateUser({password});if(error)setError(error.message);else setDone(true);setBusy(false);}
 return <div className="invite-page"><Brand/><div className="invite-panel"><h1>Uma nova senha</h1><p>Escolha uma senha segura para o seu espaço.</p>{error&&<div className="error-box" role="alert">{error}</div>}{done?<><div className="success-box">Senha atualizada com sucesso.</div><Button onClick={()=>navigate({to:'/dashboard'})}>Continuar</Button></>:<form className="form-stack" onSubmit={submit}><Field label="Nova senha"><input name="password" type="password" minLength={8} required autoComplete="new-password"/></Field><Field label="Confirmar senha"><input name="confirm" type="password" minLength={8} required autoComplete="new-password"/></Field><Button disabled={!recovery||busy} type="submit">{busy?'Salvando…':'Atualizar senha'}</Button><Button variant="link" type="button" onClick={()=>navigate({to:'/auth'})}>Voltar para entrar</Button></form>}</div></div>;
}