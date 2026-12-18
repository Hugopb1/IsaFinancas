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
} from 'lucide-react';
import type { SyncStatus } from '@/hooks/use-finance-store';

export type NavTab = 'dashboard' | 'transactions' | 'accounts' | 'reports';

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
    label: 'Visão geral',
    mobileLabel: 'Início',
    icon: LayoutDashboard,
  },
  {
    id: 'transactions',
    label: 'Lançamentos',
    mobileLabel: 'Extrato',
    icon: ArrowLeftRight,
  },
  {
    id: 'accounts',
    label: 'Contas e cartões',
    mobileLabel: 'Carteira',
    icon: CreditCard,
  },
  {
    id: 'reports',
    label: 'Relatórios',
    mobileLabel: 'Metas',
    icon: BarChart3,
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
    ? 'Modo demonstração'
    : syncStatus === 'syncing'
      ? 'Sincronizando...'
      : syncStatus === 'error'
        ? 'Erro ao sincronizar'
        : 'Sincronizado na nuvem';

  const syncSublabel = !isAuthenticated
    ? 'Dados salvos neste navegador'
    : 'Backup automático Supabase';

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-[#132348]">
      {/* Sidebar fixa Desktop (lg+) */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[224px] lg:flex-col lg:border-r lg:border-[#e2e9f4] lg:bg-white">
        {/* Marca */}
        <div className="flex h-16 items-center gap-2.5 border-b border-[#e2e9f4] px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1b52df] text-white shadow-sm">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold leading-tight text-[#132348]">
              Isabelle Finanças
            </p>
            <p className="text-[10px] font-semibold tracking-[0.08em] text-[#637593]">
              CONTROLE PESSOAL
            </p>
          </div>
        </div>

        {/* Navegação */}
        <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-5">
          <div className="space-y-6">
            <div>
              <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#637593]">
                ESPAÇO PESSOAL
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
                          ? 'bg-[#eaf0ff] font-semibold text-[#1b52df]'
                          : 'text-[#52627f] hover:bg-[#f4f7fc] hover:text-[#132348]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-[#1b52df]' : 'text-[#637593]'
                        }`}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div>
              <p className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#637593]">
                INTELIGÊNCIA ARTIFICIAL
              </p>
              <button
                type="button"
                onClick={onOpenAiAssistant}
                className="flex w-full items-center gap-2.5 rounded-xl border border-[#e2e9f4] bg-gradient-to-r from-[#eaf0ff] to-[#f4f7fc] px-3 py-2.5 text-left text-[13.5px] font-semibold text-[#1b52df] transition-all hover:border-[#1b52df]/40 hover:shadow-sm"
              >
                <Sparkles className="h-4 w-4 shrink-0 text-[#1b52df]" />
                <span>Consultor IA</span>
              </button>
            </div>
          </div>

          {/* Card inferior de status */}
          <button
            type="button"
            onClick={onOpenAccountSettings}
            className="mt-6 rounded-xl border border-[#e2e9f4] bg-[#f4f7fc] p-3 text-left transition-colors hover:border-[#1b52df]/30 hover:bg-[#eaf0ff]/50"
          >
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-2 w-2 rounded-full ${
                  !isAuthenticated
                    ? 'bg-amber-500'
                    : syncStatus === 'error'
                      ? 'bg-rose-500'
                      : syncStatus === 'syncing'
                        ? 'animate-pulse bg-[#1b52df]'
                        : 'bg-emerald-500'
                }`}
              />
              <span className="text-xs font-semibold text-[#132348]">
                {syncLabel}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-[#637593]">
              <Cloud className="h-3 w-3 shrink-0" />
              <span className="truncate">{syncSublabel}</span>
            </p>
          </button>
        </div>
      </aside>

      {/* Área principal */}
      <div className="flex min-h-screen flex-col lg:pl-[224px]">
        {/* Topbar Desktop */}
        <header className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-[#e2e9f4] bg-white/95 px-6 backdrop-blur lg:flex">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-[#637593]">Meu espaço</span>
            <span className="text-[#637593]">&gt;</span>
            <span className="font-semibold text-[#132348]">{currentNav.label}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b52df] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1644bd]"
            >
              <Plus className="h-4 w-4" />
              <span>Novo lançamento</span>
            </button>

            {/* Sino de alertas */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowAlertsPopover((prev) => !prev)}
                aria-label="Alertas financeiros"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#e2e9f4] bg-white text-[#52627f] transition-colors hover:bg-[#f4f7fc] hover:text-[#132348]"
              >
                <Bell className="h-4 w-4" />
                {pendingCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {pendingCount}
                  </span>
                )}
              </button>

              {showAlertsPopover && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#e2e9f4] bg-white p-4 shadow-lg">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#637593]">
                      Notificações
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAlertsPopover(false)}
                      className="text-xs font-medium text-[#1b52df]"
                    >
                      Fechar
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-[#52627f]">
                    {pendingCount > 0
                      ? `Você tem ${pendingCount} lançamento(s) pendente(s) no mês selecionado.`
                      : 'Tudo em dia! Nenhum lançamento pendente neste mês.'}
                  </p>
                  {pendingCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAlertsPopover(false);
                        onTabChange('transactions');
                      }}
                      className="mt-3 w-full rounded-xl bg-[#eaf0ff] py-2 text-xs font-semibold text-[#1b52df] hover:bg-[#dce6ff]"
                    >
                      Ver lançamentos
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Avatar conta / configurações */}
            <button
              type="button"
              onClick={onOpenAccountSettings}
              aria-label="Conta e configurações"
              className="flex items-center gap-2 rounded-xl border border-[#e2e9f4] bg-white py-1.5 pl-1.5 pr-3 transition-colors hover:bg-[#f4f7fc]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#eaf0ff] text-xs font-bold text-[#1b52df]">
                {initials || 'I'}
              </span>
              <span className="text-sm font-medium text-[#132348]">
                {userName}
              </span>
            </button>
          </div>
        </header>

        {/* Cabeçalho compacto Mobile (<lg) */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#e2e9f4] bg-white/95 px-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1b52df] text-white">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-[#132348]">
                Isabelle Finanças
              </p>
              <p className="text-[10px] font-medium text-[#637593]">
                {isAuthenticated ? 'Nuvem ativa' : 'Modo demo'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAiAssistant}
              className="inline-flex items-center gap-1 rounded-xl bg-[#eaf0ff] px-2.5 py-1.5 text-xs font-semibold text-[#1b52df]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>IA</span>
            </button>
            <button
              type="button"
              onClick={onOpenAccountSettings}
              aria-label="Conta e configurações"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#e2e9f4] bg-white text-[#52627f]"
            >
              <UserCircle2 className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Conteúdo principal */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 sm:px-6 lg:py-7 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Barra inferior fixa Mobile (<lg) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e2e9f4] bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto flex h-16 max-w-md items-center justify-around">
          {NAV_ITEMS.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                  active ? 'text-[#1b52df]' : 'text-[#637593]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.mobileLabel}</span>
              </button>
            );
          })}

          {/* Botão central + */}
          <button
            type="button"
            onClick={onOpenNewTransaction}
            aria-label="Novo lançamento"
            className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#1b52df] text-white shadow-lg shadow-[#1b52df]/30 transition-transform active:scale-95"
          >
            <Plus className="h-6 w-6" />
          </button>

          {NAV_ITEMS.slice(2, 4).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                  active ? 'text-[#1b52df]' : 'text-[#637593]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
