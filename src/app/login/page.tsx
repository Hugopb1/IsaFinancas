'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Lock,
  Mail,
  ShieldCheck,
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
        'O Supabase ainda não foi configurado neste ambiente. Use o Modo Demonstração para testar localmente.'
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
    setMessage('Você saiu da conta.');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7fc] px-4 py-10">
      <div className="w-full max-w-[440px]">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#1b52df] text-white shadow-sm">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[16px] font-bold leading-tight text-[#132348]">
                Isabelle Finanças
              </p>
              <p className="text-[10px] font-bold tracking-wider text-[#52627f]">
                CONTROLE PESSOAL
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#e2e9f4] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#52627f] hover:bg-[#eaf0ff] hover:text-[#1b52df]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao app
          </Link>
        </div>

        <div className="rounded-[20px] border border-[#e2e9f4] bg-white p-6 shadow-sm sm:p-7">
          {loggedEmail ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-[14px] bg-[#eaf0ff] p-4">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1b52df]" />
                <div>
                  <p className="text-[13px] font-bold text-[#132348]">
                    Sessão ativa e isolada
                  </p>
                  <p className="text-[12px] text-[#52627f]">{loggedEmail}</p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href="/"
                  className="flex flex-1 items-center justify-center rounded-[12px] bg-[#1b52df] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#1542b8]"
                >
                  Ir para meu painel
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-[12px] border border-[#e2e9f4] px-4 py-2.5 text-[13px] font-semibold text-[#52627f] hover:bg-[#f4f7fc]"
                >
                  Trocar conta
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <h1 className="text-[20px] font-bold text-[#132348]">
                  {mode === 'login' ? 'Entrar na sua conta' : 'Criar conta gratuita'}
                </h1>
                <p className="mt-1 text-[13px] text-[#52627f]">
                  Cada pessoa tem seu próprio espaço financeiro privado e sincronizado
                  entre celular e computador.
                </p>
              </div>

              <div className="mb-5 grid grid-cols-2 rounded-[12px] bg-[#f4f7fc] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setMessage(null);
                  }}
                  className={`rounded-[9px] py-2 text-[13px] font-semibold transition ${
                    mode === 'login'
                      ? 'bg-white text-[#1b52df] shadow-xs'
                      : 'text-[#52627f] hover:text-[#132348]'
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
                  className={`rounded-[9px] py-2 text-[13px] font-semibold transition ${
                    mode === 'signup'
                      ? 'bg-white text-[#1b52df] shadow-xs'
                      : 'text-[#52627f] hover:text-[#132348]'
                  }`}
                >
                  Criar conta
                </button>
              </div>

              {!supabaseConfigured && (
                <div className="mb-4 rounded-[12px] border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900">
                  <p className="font-semibold">Ambiente em Modo Demonstração</p>
                  <p className="mt-0.5 text-amber-800">
                    Para liberar logins isolados entre família e amigos, configure{' '}
                    <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> e{' '}
                    <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> na
                    Vercel (ou no <code className="font-mono">.env.local</code>).
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label className="mb-1.5 block text-[12px] font-semibold text-[#132348]">
                      Nome
                    </label>
                    <div className="relative">
                      <UserIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#637593]" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex: Tia Ana"
                        className="w-full rounded-[11px] border border-[#e2e9f4] bg-white py-2.5 pr-3 pl-9 text-[13px] text-[#132348] outline-none focus:border-[#1b52df]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-[#132348]">
                    E-mail
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#637593]" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seuemail@exemplo.com"
                      className="w-full rounded-[11px] border border-[#e2e9f4] bg-white py-2.5 pr-3 pl-9 text-[13px] text-[#132348] outline-none focus:border-[#1b52df]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-[#132348]">
                    Senha
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#637593]" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full rounded-[11px] border border-[#e2e9f4] bg-white py-2.5 pr-3 pl-9 text-[13px] text-[#132348] outline-none focus:border-[#1b52df]"
                    />
                  </div>
                </div>

                {error && (
                  <p className="rounded-[10px] bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700">
                    {error}
                  </p>
                )}

                {message && (
                  <p className="rounded-[10px] bg-emerald-50 px-3 py-2 text-[12px] font-medium text-emerald-700">
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-[12px] bg-[#1b52df] py-2.5 text-[13px] font-bold text-white transition hover:bg-[#1542b8] disabled:opacity-60"
                >
                  {loading
                    ? 'Aguarde...'
                    : mode === 'login'
                      ? 'Entrar no meu espaço'
                      : 'Criar minha conta'}
                </button>
              </form>

              <div className="mt-5 flex items-center gap-2 border-t border-[#e2e9f4] pt-4 text-[11px] text-[#637593]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#1b52df]" />
                <span>
                  Dados protegidos com isolamento por usuário (Row Level Security).
                </span>
              </div>

              <Link
                href="/"
                className="mt-3 flex w-full items-center justify-center rounded-[11px] border border-[#e2e9f4] py-2 text-[12px] font-semibold text-[#52627f] hover:bg-[#f4f7fc]"
              >
                Testar agora em Modo Demonstração
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
