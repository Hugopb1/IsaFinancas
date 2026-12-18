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
          'Conta criada! Se a confirmaÃ§Ã£o por e-mail estiver ativa no Supabase, verifique sua caixa de entrada.'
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[#2a2c29] bg-[#1a1b19] p-5 text-[#f3f4f2] shadow-2xl sm:rounded-2xl sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2a2c29] pb-3.5">
          <div>
            <h2 className="text-lg font-bold text-[#f3f4f2]">
              Conta e configuraÃ§Ãµes
            </h2>
            <p className="text-xs text-[#737a72]">
              SincronizaÃ§Ã£o na nuvem, instalaÃ§Ã£o PWA e chaves de IA.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-xl p-1.5 text-[#737a72] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* SeÃ§Ã£o Conta / Supabase */}
          <section className="rounded-2xl border border-[#2a2c29] bg-[#222421]/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-[#60a5fa]" />
                <h3 className="text-sm font-bold text-[#f3f4f2]">
                  SincronizaÃ§Ã£o na nuvem (Supabase)
                </h3>
              </div>
              <Link
                href="/login"
                onClick={onClose}
                className="text-xs font-semibold text-[#60a5fa] hover:underline"
              >
                Abrir pÃ¡gina de Login
              </Link>
            </div>

            {!supabaseConfigured ? (
              <p className="mt-2 text-xs leading-relaxed text-[#9ca39b]">
                VocÃª estÃ¡ no <strong className="text-[#f3f4f2]">modo local/demonstraÃ§Ã£o</strong>. Seus dados
                estÃ£o salvos no navegador. Para ativar login e backup na nuvem,
                configure{' '}
                <code className="rounded bg-[#1a1b19] px-1 py-0.5 text-[11px] text-[#60a5fa]">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>{' '}
                e{' '}
                <code className="rounded bg-[#1a1b19] px-1 py-0.5 text-[11px] text-[#60a5fa]">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>
                .
              </p>
            ) : authUser ? (
              <div className="mt-3 space-y-2 rounded-xl border border-[#2a2c29] bg-[#1a1b19] p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#f3f4f2]">
                      {userName} ({authUser.email})
                    </p>
                    <p
                      className={`text-xs font-medium ${
                        syncStatus === 'error'
                          ? 'text-[#f06573]'
                          : syncStatus === 'syncing'
                            ? 'text-amber-300'
                            : 'text-[#60a5fa]'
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
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f6bff]/50 bg-[#2f6bff]/10 px-3 py-1.5 text-xs font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/20 disabled:opacity-60"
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
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#e05260]/40 bg-[#e05260]/10 px-3 py-1.5 text-xs font-semibold text-[#f06573] transition-colors hover:bg-[#e05260]/20"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sair</span>
                    </button>
                  </div>
                </div>
                {syncError && (
                  <p className="rounded-lg bg-[#e05260]/15 px-2.5 py-2 text-[11px] font-medium text-[#f06573]">
                    {syncError}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="mt-3 space-y-3">
                <div className="flex rounded-xl border border-[#2a2c29] bg-[#1a1b19] p-1">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                      authMode === 'login'
                        ? 'bg-[#2f6bff] text-[#111210]'
                        : 'text-[#9ca39b] hover:text-[#f3f4f2]'
                    }`}
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('signup')}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                      authMode === 'signup'
                        ? 'bg-[#2f6bff] text-[#111210]'
                        : 'text-[#9ca39b] hover:text-[#f3f4f2]'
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
                    className="w-full rounded-xl border border-[#2a2c29] bg-[#1a1b19] px-3 py-2 text-sm text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
                  />
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full rounded-xl border border-[#2a2c29] bg-[#1a1b19] px-3 py-2 text-sm text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Senha (mÃ­n. 6 caracteres)"
                  className="w-full rounded-xl border border-[#2a2c29] bg-[#1a1b19] px-3 py-2 text-sm text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
                />

                {authError && (
                  <p className="text-xs font-medium text-[#f06573]">{authError}</p>
                )}
                {authMessage && (
                  <p className="text-xs font-medium text-[#60a5fa]">
                    {authMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-xl bg-[#2f6bff] py-2 text-xs font-bold text-[#111210] transition-colors hover:bg-[#2457d6] disabled:opacity-60"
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

          {/* SeÃ§Ã£o Chaves de IA */}
          <section className="rounded-2xl border border-[#2a2c29] bg-[#222421]/40 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#60a5fa]" />
                <h3 className="text-sm font-bold text-[#f3f4f2]">
                  Chaves gratuitas de IA (opcional)
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#737a72]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#60a5fa]" />
                Salvas sÃ³ no navegador
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#9ca39b]">
              O app jÃ¡ possui fallback local gratuito. Se quiser usar modelos
              em nuvem gratuitos, cole suas chaves abaixo:
            </p>

            <form onSubmit={handleSaveKeys} className="mt-3 space-y-2.5">
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="Gemini API Key (Google AI Studio)"
                className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-xs text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
              />
              <input
                type="password"
                value={groqKey}
                onChange={(e) => setGroqKey(e.target.value)}
                placeholder="Groq API Key"
                className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-xs text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
              />
              <input
                type="password"
                value={openrouterKey}
                onChange={(e) => setOpenrouterKey(e.target.value)}
                placeholder="OpenRouter API Key"
                className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-xs text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f6bff]/60 bg-[#2f6bff]/10 px-4 py-2 text-xs font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/20"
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

          {/* AÃ§Ãµes PWA & Reset */}
          <section className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2a2c29] pt-4">
            {installPrompt && !pwaInstalled ? (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2f6bff] px-4 py-2 text-xs font-bold text-[#111210] transition-colors hover:bg-[#2457d6]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Instalar aplicativo (PWA)</span>
              </button>
            ) : (
              <span className="text-xs text-[#737a72]">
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e05260]/40 bg-[#e05260]/10 px-3.5 py-2 text-xs font-semibold text-[#f06573] transition-colors hover:bg-[#e05260]/20"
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
