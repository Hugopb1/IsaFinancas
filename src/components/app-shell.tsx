'use client';

import { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Cloud,
  CreditCard,
  LayoutDashboard,
  Plus,
  Sparkles,
  TrendingUp,
  UserCircle2,
  Users,
} from 'lucide-react';
import type { SyncStatus } from '@/hooks/use-finance-store';

export type NavTab = 'dashboard' | 'transactions' | 'splits' | 'reports' | 'accounts';

interface AppShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenNewTransaction: () => void;
  onOpenAiAssistant: () => void;
  onOpenAccountSettings: () => void;
  userName: string;
  isAuthenticated: boolean;
  syncStatus: SyncStatus;
  pendingCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: 'dashboard',
    label: 'VisÃ£o geral',
    mobileLabel: 'InÃ­cio',
    icon: LayoutDashboard,
  },
  {
    id: 'transactions',
    label: 'LanÃ§amentos',
    mobileLabel: 'Extrato',
    icon: ArrowLeftRight,
  },
  {
    id: 'splits',
    label: 'CobranÃ§as',
    mobileLabel: 'Cobrar',
    icon: Users,
  },
  {
    id: 'reports',
    label: 'RelatÃ³rios',
    mobileLabel: 'RelatÃ³rios',
    icon: BarChart3,
  },
  {
    id: 'accounts',
    label: 'Contas e cartÃµes',
    mobileLabel: 'Contas',
    icon: CreditCard,
  },
];

export function AppShell({
  activeTab,
  onTabChange,
  onOpenNewTransaction,
  onOpenAiAssistant,
  onOpenAccountSettings,
  userName,
  isAuthenticated,
  syncStatus,
  pendingCount,
  children,
}: AppShellProps) {
  const [showAlertsPopover, setShowAlertsPopover] = useState(false);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];
  const initials = (userName || 'I')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const syncLabel = !isAuthenticated
    ? 'Modo demonstraÃ§Ã£o'
    : syncStatus === 'syncing'
      ? 'Sincronizando...'
      : syncStatus === 'error'
        ? 'Erro ao sincronizar'
        : 'Sincronizado na nuvem';

  const syncSublabel = !isAuthenticated
    ? 'Dados salvos neste navegador'
    : 'Backup automÃ¡tico Supabase';

  return (
    <div className="min-h-screen bg-[#111210] text-[#f3f4f2]">
      {/* Sidebar fixa Desktop (lg+) */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[228px] lg:flex-col lg:border-r lg:border-[#262825] lg:bg-[#161715]">
        {/* Marca */}
        <div className="flex h-16 items-center gap-2.5 border-b border-[#262825] px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2f6bff] text-[#111210] shadow-sm shadow-[#2f6bff]/20">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold leading-tight text-[#2f6bff]">
              Isabelle FinanÃ§as
            </p>
            <p className="text-[10px] font-semibold tracking-[0.08em] text-[#737a72]">
              CONTROLE PESSOAL
            </p>
          </div>
        </div>

        {/* NavegaÃ§Ã£o */}
        <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-5">
          <div className="space-y-6">
            <div>
              <button
                type="button"
                onClick={onOpenNewTransaction}
                className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#e05260] px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-md shadow-[#e05260]/20 transition-colors hover:bg-[#c9414f]"
              >
                <Plus className="h-4 w-4" />
                <span>Novo lanÃ§amento</span>
              </button>

              <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#737a72]">
                MENU PRINCIPAL
              </p>
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onTabChange(item.id)}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-medium transition-colors ${
                        active
                          ? 'bg-[#2f6bff]/15 font-semibold text-[#60a5fa]'
                          : 'text-[#9ca39b] hover:bg-[#222421] hover:text-[#f3f4f2]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-[#60a5fa]' : 'text-[#737a72]'
                        }`}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div>
              <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#737a72]">
                INTELIGÃŠNCIA ARTIFICIAL
              </p>
              <button
                type="button"
                onClick={onOpenAiAssistant}
                className="flex w-full items-center gap-2.5 rounded-xl border border-[#2653c4]/60 bg-[#2f6bff]/10 px-3 py-2.5 text-left text-[13.5px] font-semibold text-[#60a5fa] transition-all hover:border-[#2f6bff] hover:bg-[#2f6bff]/15"
              >
                <Sparkles className="h-4 w-4 shrink-0 text-[#60a5fa]" />
                <span>Consultor IA</span>
              </button>
            </div>
          </div>

          {/* Card inferior de status */}
          <button
            type="button"
            onClick={onOpenAccountSettings}
            className="mt-6 rounded-xl border border-[#2a2c29] bg-[#1a1b19] p-3 text-left transition-colors hover:border-[#2f6bff]/40 hover:bg-[#222421]"
          >
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-2 w-2 rounded-full ${
                  !isAuthenticated
                    ? 'bg-amber-400'
                    : syncStatus === 'error'
                      ? 'bg-[#e05260]'
                      : syncStatus === 'syncing'
                        ? 'animate-pulse bg-[#60a5fa]'
                        : 'bg-[#2f6bff]'
                }`}
              />
              <span className="text-xs font-semibold text-[#f3f4f2]">
                {syncLabel}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-[#737a72]">
              <Cloud className="h-3 w-3 shrink-0" />
              <span className="truncate">{syncSublabel}</span>
            </p>
          </button>
        </div>
      </aside>

      {/* Ãrea principal */}
      <div className="flex min-h-screen flex-col lg:pl-[228px]">
        {/* Topbar Desktop */}
        <header className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-[#262825] bg-[#111210]/90 px-6 backdrop-blur lg:flex">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-[#737a72]">Meu espaÃ§o</span>
            <span className="text-[#737a72]">&gt;</span>
            <span className="font-semibold text-[#f3f4f2]">{currentNav.label}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#e05260] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#e05260]/20 transition-colors hover:bg-[#c9414f]"
            >
              <Plus className="h-4 w-4" />
              <span>Novo lanÃ§amento</span>
            </button>

            {/* Sino de alertas */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowAlertsPopover((prev) => !prev)}
                aria-label="Alertas financeiros"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#2a2c29] bg-[#1a1b19] text-[#9ca39b] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
              >
                <Bell className="h-4 w-4" />
                {pendingCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e05260] px-1 text-[10px] font-bold text-white">
                    {pendingCount}
                  </span>
                )}
              </button>

              {showAlertsPopover && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-4 shadow-2xl">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#737a72]">
                      NotificaÃ§Ãµes
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAlertsPopover(false)}
                      className="text-xs font-medium text-[#60a5fa] hover:underline"
                    >
                      Fechar
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-[#9ca39b]">
                    {pendingCount > 0
                      ? `VocÃª tem ${pendingCount} lanÃ§amento(s) pendente(s) no mÃªs selecionado.`
                      : 'Tudo em dia! Nenhum lanÃ§amento pendente neste mÃªs.'}
                  </p>
                  {pendingCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAlertsPopover(false);
                        onTabChange('transactions');
                      }}
                      className="mt-3 w-full rounded-xl border border-[#2f6bff]/60 bg-[#2f6bff]/10 py-2 text-xs font-semibold text-[#60a5fa] hover:bg-[#2f6bff]/20"
                    >
                      Ver lanÃ§amentos
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Avatar conta / configuraÃ§Ãµes */}
            <button
              type="button"
              onClick={onOpenAccountSettings}
              aria-label="Conta e configuraÃ§Ãµes"
              className="flex items-center gap-2 rounded-xl border border-[#2a2c29] bg-[#1a1b19] py-1.5 pl-1.5 pr-3 transition-colors hover:bg-[#222421]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2f6bff]/15 text-xs font-bold text-[#60a5fa]">
                {initials || 'I'}
              </span>
              <span className="text-sm font-medium text-[#f3f4f2]">
                {userName}
              </span>
            </button>
          </div>
        </header>

        {/* CabeÃ§alho compacto Mobile (<lg) */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#262825] bg-[#111210]/95 px-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2f6bff] text-[#111210]">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-[#f3f4f2]">
                Isabelle FinanÃ§as
              </p>
              <p className="text-[10px] font-medium text-[#737a72]">
                {isAuthenticated ? 'Nuvem ativa' : 'Modo demo'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAiAssistant}
              className="inline-flex items-center gap-1 rounded-xl border border-[#2653c4]/60 bg-[#2f6bff]/15 px-2.5 py-1.5 text-xs font-semibold text-[#60a5fa]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>IA</span>
            </button>
            <button
              type="button"
              onClick={onOpenAccountSettings}
              aria-label="Conta e configuraÃ§Ãµes"
              className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-[#2a2c29] bg-[#1a1b19] text-[#9ca39b]"
            >
              <UserCircle2 className="h-4 w-4" />
              {pendingCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#e05260]" />
              )}
            </button>
          </div>
        </header>

        {/* ConteÃºdo principal */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-28 sm:px-6 lg:py-7 lg:pb-10">
          {children}
        </main>
      </div>

      {/* BotÃ£o flutuante redondo coral-vermelho (+) Mobile (<lg) */}
      <button
        type="button"
        onClick={onOpenNewTransaction}
        aria-label="Novo lanÃ§amento"
        className="fixed bottom-24 right-4 z-30 flex h-13 w-13 items-center justify-center rounded-full bg-[#e05260] text-white shadow-lg shadow-[#e05260]/35 transition-transform hover:bg-[#c9414f] active:scale-95 lg:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Dock flutuante em pÃ­lula Mobile (<lg) */}
      <nav
        aria-label="NavegaÃ§Ã£o principal"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-3 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="pointer-events-auto flex w-full max-w-[404px] items-center justify-between gap-1 rounded-full border border-[#2a2c29] bg-[#1a1b19]/95 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-md">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[10px] font-semibold transition-all ${
                  active
                    ? 'bg-[#2f6bff] text-[#111210] shadow-sm shadow-[#2f6bff]/30'
                    : 'text-[#737a72] hover:text-[#f3f4f2]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="leading-none">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
