'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  ShieldCheck,
  TrendingUp,
  User as UserIcon,
} from 'lucide-react';
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const supabaseConfigured = isSupabaseConfigured();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loggedEmail, setLoggedEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!supabaseConfigured) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) {
        setLoggedEmail(data.user.email);
      }
    });
  }, [supabaseConfigured]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        'O Supabase ainda nÃ£o foi configurado neste ambiente. Use o Modo DemonstraÃ§Ã£o para testar localmente.'
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
          return;
        }
        router.push('/');
        router.refresh();
      } else {
        const trimmedName = fullName.trim();
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: trimmedName ? { data: { full_name: trimmedName } } : undefined,
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.session) {
          router.push('/');
          router.refresh();
        } else {
          setMessage(
            'Conta criada! Verifique seu e-mail para confirmar o cadastro antes de entrar.'
          );
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setLoggedEmail(null);
    setMessage('VocÃª saiu da conta.');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#111210] px-4 py-10 text-[#f3f4f2]">
      <div className="w-full max-w-[440px]">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2f6bff] text-[#111210] shadow-sm shadow-[#2f6bff]/20">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[16px] font-bold leading-tight text-[#f3f4f2]">
                Isabelle FinanÃ§as
              </p>
              <p className="text-[10px] font-bold tracking-wider text-[#9ca39b]">
                CONTROLE PESSOAL
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a2c29] bg-[#1a1b19] px-3 py-1.5 text-[12px] font-semibold text-[#9ca39b] transition-colors hover:border-[#2f6bff]/50 hover:text-[#60a5fa]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao app
          </Link>
        </div>

        <div className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-6 shadow-xl sm:p-7">
          {loggedEmail ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl border border-[#2f6bff]/30 bg-[#2f6bff]/10 p-4">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#60a5fa]" />
                <div>
                  <p className="text-[13px] font-bold text-[#f3f4f2]">
                    SessÃ£o ativa e isolada
                  </p>
                  <p className="text-[12px] text-[#9ca39b]">{loggedEmail}</p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href="/"
                  className="flex flex-1 items-center justify-center rounded-xl bg-[#2f6bff] px-4 py-2.5 text-[13px] font-semibold text-[#111210] transition-colors hover:bg-[#2457d6]"
                >
                  Ir para meu painel
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-xl border border-[#2a2c29] bg-[#222421] px-4 py-2.5 text-[13px] font-semibold text-[#9ca39b] transition-colors hover:text-[#f3f4f2]"
                >
                  Trocar conta
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <h1 className="text-[20px] font-bold text-[#f3f4f2]">
                  {mode === 'login' ? 'Entrar na sua conta' : 'Criar conta gratuita'}
                </h1>
                <p className="mt-1 text-[13px] text-[#9ca39b]">
                  Cada pessoa tem seu prÃ³prio espaÃ§o financeiro privado e sincronizado
                  entre celular e computador.
                </p>
              </div>

              <div className="mb-5 grid grid-cols-2 rounded-xl border border-[#2a2c29] bg-[#222421] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setMessage(null);
                  }}
                  className={`rounded-lg py-2 text-[13px] font-semibold transition ${
                    mode === 'login'
                      ? 'bg-[#2f6bff] text-[#111210] shadow-xs'
                      : 'text-[#9ca39b] hover:text-[#f3f4f2]'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                    setMessage(null);
                  }}
                  className={`rounded-lg py-2 text-[13px] font-semibold transition ${
                    mode === 'signup'
                      ? 'bg-[#2f6bff] text-[#111210] shadow-xs'
                      : 'text-[#9ca39b] hover:text-[#f3f4f2]'
                  }`}
                >
                  Criar conta
                </button>
              </div>

              {!supabaseConfigured && (
                <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[12px] text-amber-200">
                  <p className="font-semibold text-amber-300">Ambiente em Modo DemonstraÃ§Ã£o</p>
                  <p className="mt-0.5 text-amber-200/80">
                    Para liberar logins isolados entre famÃ­lia e amigos, configure{' '}
                    <code className="font-mono text-amber-300">NEXT_PUBLIC_SUPABASE_URL</code> e{' '}
                    <code className="font-mono text-amber-300">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> na
                    Vercel (ou no <code className="font-mono text-amber-300">.env.local</code>).
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label className="mb-1.5 block text-[12px] font-semibold text-[#9ca39b]">
                      Nome
                    </label>
                    <div className="relative">
                      <UserIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#737a72]" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex: Tia Ana"
                        className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] py-2.5 pr-3 pl-9 text-[13px] text-[#f3f4f2] placeholder:text-[#737a72] outline-none focus:border-[#2f6bff]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-[#9ca39b]">
                    E-mail
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#737a72]" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seuemail@exemplo.com"
                      className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] py-2.5 pr-3 pl-9 text-[13px] text-[#f3f4f2] placeholder:text-[#737a72] outline-none focus:border-[#2f6bff]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-[#9ca39b]">
                    Senha
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#737a72]" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="MÃ­nimo 6 caracteres"
                      className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] py-2.5 pr-3 pl-9 text-[13px] text-[#f3f4f2] placeholder:text-[#737a72] outline-none focus:border-[#2f6bff]"
                    />
                  </div>
                </div>

                {error && (
                  <p className="rounded-xl border border-[#e05260]/30 bg-[#e05260]/10 px-3 py-2 text-[12px] font-medium text-[#f06573]">
                    {error}
                  </p>
                )}

                {message && (
                  <p className="rounded-xl border border-[#2f6bff]/30 bg-[#2f6bff]/10 px-3 py-2 text-[12px] font-medium text-[#60a5fa]">
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#2f6bff] py-2.5 text-[13px] font-bold text-[#111210] transition hover:bg-[#2457d6] disabled:opacity-60"
                >
                  {loading
                    ? 'Aguarde...'
                    : mode === 'login'
                      ? 'Entrar no meu espaÃ§o'
                      : 'Criar minha conta'}
                </button>
              </form>

              <div className="mt-5 flex items-center gap-2 border-t border-[#2a2c29] pt-4 text-[11px] text-[#737a72]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#60a5fa]" />
                <span>
                  Dados protegidos com isolamento por usuÃ¡rio (Row Level Security).
                </span>
              </div>

              <Link
                href="/"
                className="mt-3 flex w-full items-center justify-center rounded-xl border border-[#2f6bff]/50 py-2 text-[12px] font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/10"
              >
                Testar agora em Modo DemonstraÃ§Ã£o
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
