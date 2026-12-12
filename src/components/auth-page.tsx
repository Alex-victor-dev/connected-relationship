import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { ArrowRight, LockKeyhole, Mail, Heart } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { Button } from '@/components/ui/button';
import { Brand, Field } from '@/components/common';
import couple from '@/assets/couple.jpg';
export function safeNext(value?: string) { return value && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : '/dashboard'; }
export function AuthPage({ next, embedded }: { next?: string | undefined; embedded?: boolean }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login'|'signup'|'forgot'>('login');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const destination = safeNext(next);
  useEffect(() => { supabase.auth.getUser().then(({data}) => { if (data.user) navigate({to:destination}); }); }, [destination, navigate]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(''); setNotice(''); setBusy(true);
    const form = new FormData(e.currentTarget); const email = String(form.get('email')); const password = String(form.get('password') ?? '');
    try {
      if (mode === 'forgot') {
        const {error} = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error; setNotice('Se este e-mail estiver cadastrado, você receberá um link para redefinir sua senha.');
      } else if (mode === 'signup') {
        const {error, data} = await supabase.auth.signUp({email, password, options: { data: {name: String(form.get('name')).trim()}, emailRedirectTo: `${window.location.origin}/auth?next=${encodeURIComponent(destination)}` }});
        if (error) throw error;
        if (data.session) await navigate({to: destination});
        else setNotice('Conta criada! Confira seu e-mail e confirme o cadastro para entrar. Seu convite continuará disponível.');
      } else {
        const {error} = await supabase.auth.signInWithPassword({email, password}); if (error) throw error; localStorage.setItem('nr:last-email', email);
        await navigate({to:destination});
      }
    } catch (err) { const msg = (err as {message?:string}).message ?? ''; setError(msg.includes('Invalid login') ? 'E-mail ou senha incorretos.' : msg.includes('Email not confirmed') ? 'Confirme seu e-mail antes de entrar.' : msg.includes('already registered') ? 'Este e-mail já está cadastrado. Entre na sua conta.' : msg.includes('rate limit') ? 'Aguarde um pouco antes de tentar novamente.' : msg || 'Não foi possível continuar. Tente novamente.'); }
    finally { setBusy(false); }
  }
  async function google() {
    setError(''); setBusy(true);
    try { sessionStorage.setItem('auth_next', destination); const result = await lovable.auth.signInWithOAuth('google', {redirect_uri: `${window.location.origin}/auth`}); if(result.error) throw result.error; if(!result.redirected) await navigate({to:destination}); }
    catch { setError('Não foi possível entrar com o Google. Tente novamente.'); } finally { setBusy(false); }
  }
  const formSide = <section className="auth-form-side"><div className="auth-form"><Brand/><p className="eyebrow">EXCELÊNCIA A DOIS</p><h1>{mode==='signup'?'Comece sua história':mode==='forgot'?'Recupere seu acesso':'Que bom ter você aqui'}</h1><p className="page-description">{mode==='signup'?'Sua conta é individual. A jornada é compartilhada.':mode==='forgot'?'Enviaremos um link seguro para o seu e-mail.':'Entre no seu espaço de cuidado e conexão.'}</p>{mode!=='forgot'&&<div className="auth-tabs"><Button variant={mode==='login'?'secondary':'ghost'} onClick={()=>{setMode('login');setError('');setNotice('');}}>Entrar</Button><Button variant={mode==='signup'?'secondary':'ghost'} onClick={()=>{setMode('signup');setError('');setNotice('');}}>Criar conta</Button></div>}{error&&<div role="alert" className="error-box">{error}</div>}{notice&&<div role="status" className="success-box"><Mail size={20}/>{notice}</div>}{typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('idle')==='1'&&!error&&!notice&&<div role="status" className="success-box">Sua sessão foi encerrada após 10 minutos sem uso, para proteger sua privacidade.</div>}<form className="form-stack" onSubmit={submit}>{mode==='signup'&&<Field label="Seu nome"><input name="name" placeholder="Como você prefere ser chamado(a)?" autoComplete="name" required minLength={2} maxLength={120}/></Field>}<Field label="E-mail"><input name="email" type="email" defaultValue={typeof window!=="undefined"?localStorage.getItem("nr:last-email")??"":""} placeholder="voce@exemplo.com" autoComplete="email" required/></Field>{mode!=='forgot'&&<Field label="Senha"><input name="password" type="password" placeholder={mode==='signup'?'Pelo menos 8 caracteres':'Sua senha'} autoComplete={mode==='signup'?'new-password':'current-password'} required minLength={8}/></Field>}{mode==='login'&&<Button type="button" variant="link" className="self-end px-0 h-auto text-xs" onClick={()=>{setMode('forgot');setNotice('');setError('');}}>Esqueci minha senha</Button>}<Button size="lg" disabled={busy} type="submit">{busy?'Aguarde…':mode==='signup'?'Criar minha conta':mode==='forgot'?'Enviar link de recuperação':'Entrar na minha conta'}<ArrowRight/></Button></form>{mode!=='forgot'?<><div className="auth-divider">OU CONTINUE COM</div><Button variant="outline" className="w-full h-11" disabled={busy} onClick={google}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3c-.9.6-2 .9-3.4.9a6 6 0 1 1 0-12c1.5 0 2.8.5 3.8 1.5l3-3A10 10 0 1 0 12 22c2.7 0 5-.9 6.7-2.5 1.9-1.8 2.9-4.2 2.9-7.3Z"/></svg>Continuar com Google</Button></>:<Button variant="link" className="w-full mt-5" onClick={()=>{setMode('login');setError('');setNotice('');}}>Voltar para entrar</Button>}<p className="auth-footer"><LockKeyhole size={13}/> Seu espaço é privado. Sua conexão é o que importa.</p></div></section>;
  if (embedded) return formSide;
  return <div className="auth-page"><section className="auth-visual"><img className="auth-photo" src={couple} alt="Casal junto à beira-mar" width={1024} height={1536}/><div className="auth-shade"/><Brand/><div className="auth-message"><p className="eyebrow">UM COMPROMISSO COM VOCÊS DOIS</p><h1>Nosso Relacionamento</h1><p>Um espaço para cuidar da conexão, celebrar a evolução e construir, juntos, a melhor versão da sua história.</p><div className="auth-footer"><Heart size={13}/> Pequenos cuidados. Grandes conexões.</div></div></section>{formSide}</div>;
}