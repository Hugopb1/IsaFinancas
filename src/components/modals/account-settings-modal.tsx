'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { User } from '@supabase/supabase-js';
import {
  Check,
  Cloud,
  Download,
  KeyRound,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AIUserKeys } from '@/types/finance';
import type { SyncStatus } from '@/hooks/use-finance-store';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AccountSettingsModalProps {
  open: boolean;
  onClose: () => void;
  userName: string;
  authUser: User | null;
  syncStatus: SyncStatus;
  syncError?: string | null;
  onSyncNow?: () => Promise<void>;
  supabaseConfigured: boolean;
  aiKeys: AIUserKeys;
  onSaveAiKeys: (keys: AIUserKeys) => void;
  onSignIn: (email: string, password: string) => Promise<{ error?: string }>;
  onSignUp: (
    email: string,
    password: string,
    fullName?: string
  ) => Promise<{ error?: string }>;
  onSignOut: () => Promise<void>;
  onResetDemoData: () => void;
}

export function AccountSettingsModal({
  open,
  onClose,
  userName,
  authUser,
  syncStatus,
  syncError,
  onSyncNow,
  supabaseConfigured,
  aiKeys,
  onSaveAiKeys,
  onSignIn,
  onSignUp,
  onSignOut,
  onResetDemoData,
}: AccountSettingsModalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [geminiKey, setGeminiKey] = useState(aiKeys.geminiKey ?? '');
  const [groqKey, setGroqKey] = useState(aiKeys.groqKey ?? '');
  const [openrouterKey, setOpenrouterKey] = useState(aiKeys.openrouterKey ?? '');
  const [keysSaved, setKeysSaved] = useState(false);

  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [pwaInstalled, setPwaInstalled] = useState(false);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setPwaInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (!open) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setAuthLoading(true);
    try {
      const res =
        authMode === 'login'
          ? await onSignIn(email, password)
          : await onSignUp(email, password, fullName);
      if (res.error) {
        setAuthError(res.error);
      } else if (authMode === 'signup') {
        setAuthMessage(
          'Conta criada! Se a confirmação por e-mail estiver ativa no Supabase, verifique sua caixa de entrada.'
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveKeys = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAiKeys({
      geminiKey,
      groqKey,
      openrouterKey,
    });
    setKeysSaved(true);
    window.setTimeout(() => setKeysSaved(false), 2500);
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#132348]/40 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[#e2e9f4] bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e2e9f4] pb-3.5">
          <div>
            <h2 className="text-lg font-bold text-[#132348]">
              Conta e configurações
            </h2>
            <p className="text-xs text-[#637593]">
              Sincronização na nuvem, instalação PWA e chaves de IA.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-xl p-1.5 text-[#637593] hover:bg-[#f4f7fc] hover:text-[#132348]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* Seção Conta / Supabase */}
          <section className="rounded-2xl border border-[#e2e9f4] bg-[#f4f7fc]/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-[#1b52df]" />
                <h3 className="text-sm font-bold text-[#132348]">
                  Sincronização na nuvem (Supabase)
                </h3>
              </div>
              <Link
                href="/login"
                onClick={onClose}
                className="text-xs font-semibold text-[#1b52df] hover:underline"
              >
                Abrir página de Login
              </Link>
            </div>

            {!supabaseConfigured ? (
              <p className="mt-2 text-xs leading-relaxed text-[#52627f]">
                Você está no <strong>modo local/demonstração</strong>. Seus dados
                estão salvos no navegador. Para ativar login e backup na nuvem,
                configure{' '}
                <code className="rounded bg-white px-1 py-0.5 text-[11px]">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>{' '}
                e{' '}
                <code className="rounded bg-white px-1 py-0.5 text-[11px]">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>
                .
              </p>
            ) : authUser ? (
              <div className="mt-3 space-y-2 rounded-xl border border-[#e2e9f4] bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#132348]">
                      {userName} ({authUser.email})
                    </p>
                    <p
                      className={`text-xs font-medium ${
                        syncStatus === 'error'
                          ? 'text-rose-600'
                          : syncStatus === 'syncing'
                            ? 'text-[#1b52df]'
                            : 'text-emerald-600'
                      }`}
                    >
                      Status:{' '}
                      {syncStatus === 'syncing'
                        ? 'Sincronizando...'
                        : syncStatus === 'error'
                          ? 'Erro ao sincronizar'
                          : 'Sincronizado na nuvem'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {onSyncNow && (
                      <button
                        type="button"
                        onClick={() => void onSyncNow()}
                        disabled={syncStatus === 'syncing'}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2e9f4] px-3 py-1.5 text-xs font-semibold text-[#1b52df] hover:bg-[#eaf0ff] disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${
                            syncStatus === 'syncing' ? 'animate-spin' : ''
                          }`}
                        />
                        <span>Sincronizar</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2e9f4] px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sair</span>
                    </button>
                  </div>
                </div>
                {syncError && (
                  <p className="rounded-lg bg-rose-50 px-2.5 py-2 text-[11px] font-medium text-rose-700">
                    {syncError}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="mt-3 space-y-3">
                <div className="flex rounded-xl border border-[#e2e9f4] bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                      authMode === 'login'
                        ? 'bg-[#eaf0ff] text-[#1b52df]'
                        : 'text-[#52627f]'
                    }`}
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('signup')}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                      authMode === 'signup'
                        ? 'bg-[#eaf0ff] text-[#1b52df]'
                        : 'text-[#52627f]'
                    }`}
                  >
                    Criar conta
                  </button>
                </div>

                {authMode === 'signup' && (
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Seu nome"
                    className="w-full rounded-xl border border-[#e2e9f4] bg-white px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                  />
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full rounded-xl border border-[#e2e9f4] bg-white px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Senha (mín. 6 caracteres)"
                  className="w-full rounded-xl border border-[#e2e9f4] bg-white px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                />

                {authError && (
                  <p className="text-xs font-medium text-rose-600">{authError}</p>
                )}
                {authMessage && (
                  <p className="text-xs font-medium text-emerald-600">
                    {authMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-xl bg-[#1b52df] py-2 text-xs font-semibold text-white hover:bg-[#1644bd] disabled:opacity-60"
                >
                  {authLoading
                    ? 'Aguarde...'
                    : authMode === 'login'
                      ? 'Entrar e sincronizar'
                      : 'Criar conta'}
                </button>
              </form>
            )}
          </section>

          {/* Seção Chaves de IA */}
          <section className="rounded-2xl border border-[#e2e9f4] bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#1b52df]" />
                <h3 className="text-sm font-bold text-[#132348]">
                  Chaves gratuitas de IA (opcional)
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#637593]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Salvas só no navegador
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#52627f]">
              O app já possui fallback local gratuito. Se quiser usar modelos
              em nuvem gratuitos, cole suas chaves abaixo:
            </p>

            <form onSubmit={handleSaveKeys} className="mt-3 space-y-2.5">
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="Gemini API Key (Google AI Studio)"
                className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-xs text-[#132348] focus:border-[#1b52df] focus:outline-none"
              />
              <input
                type="password"
                value={groqKey}
                onChange={(e) => setGroqKey(e.target.value)}
                placeholder="Groq API Key"
                className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-xs text-[#132348] focus:border-[#1b52df] focus:outline-none"
              />
              <input
                type="password"
                value={openrouterKey}
                onChange={(e) => setOpenrouterKey(e.target.value)}
                placeholder="OpenRouter API Key"
                className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-xs text-[#132348] focus:border-[#1b52df] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#eaf0ff] px-4 py-2 text-xs font-semibold text-[#1b52df] hover:bg-[#dce6ff]"
              >
                {keysSaved ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Chaves salvas!</span>
                  </>
                ) : (
                  <span>Salvar chaves</span>
                )}
              </button>
            </form>
          </section>

          {/* Ações PWA & Reset */}
          <section className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e9f4] pt-4">
            {installPrompt && !pwaInstalled ? (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b52df] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1644bd]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Instalar aplicativo (PWA)</span>
              </button>
            ) : (
              <span className="text-xs text-[#637593]">
                {pwaInstalled
                  ? 'Aplicativo instalado neste dispositivo.'
                  : 'Use o menu do navegador para instalar no PC ou celular.'}
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                onResetDemoData();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Resetar dados demo</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
