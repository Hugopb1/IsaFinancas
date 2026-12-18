'use client';

import { useMemo, useSyncExternalStore } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard as CreditCardIcon,
  Eye,
  EyeOff,
  Landmark,
  Pencil,
  Plus,
  Sparkles,
  Upload,
  Users,
  Wallet,
} from 'lucide-react';
import type { FinanceState, Transaction } from '@/types/finance';
import {
  formatBRL,
  formatMonthLabel,
  shiftMonth,
  type MonthSummary,
} from '@/lib/finance-utils';
import { CategoryIcon } from '@/components/category-icon';
import type { NavTab } from '@/components/app-shell';

interface DashboardViewProps {
  state: FinanceState;
  selectedMonth: string;
  onChangeMonth: (month: string) => void;
  monthSummary: MonthSummary;
  hideBalances: boolean;
  onToggleHideBalances: () => void;
  onTogglePaid: (txId: string) => void;
  onEditTransaction?: (tx: Transaction) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenAiAssistant: () => void;
  onOpenNewTransaction: () => void;
  onOpenImport: () => void;
  onOpenSplits: () => void;
}

const emptySubscribe = () => () => {};

function getClientGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function splitBRLDisplay(cents: number): {
  sign: string;
  integer: string;
  decimal: string;
} {
  const isNegative = cents < 0;
  const absCents = Math.abs(Math.round(cents));
  const integerPart = Math.floor(absCents / 100).toLocaleString('pt-BR');
  const decimalPart = String(absCents % 100).padStart(2, '0');
  return {
    sign: isNegative ? '-' : '',
    integer: integerPart,
    decimal: `,${decimalPart}`,
  };
}

export function DashboardView({
  state,
  selectedMonth,
  onChangeMonth,
  monthSummary,
  hideBalances,
  onToggleHideBalances,
  onTogglePaid,
  onEditTransaction,
  onNavigate,
  onOpenAiAssistant,
  onOpenNewTransaction,
  onOpenImport,
  onOpenSplits,
}: DashboardViewProps) {
  const greeting = useSyncExternalStore(
    emptySubscribe,
    getClientGreeting,
    () => 'Olá'
  );

  const maskValue = (cents: number) =>
    hideBalances ? 'R$ ••••••' : formatBRL(cents);

  const monthTransactions = useMemo(
    () =>
      state.transactions
        .filter((tx) => tx.competenceMonth === selectedMonth)
        .sort((a, b) => b.dateISO.localeCompare(a.dateISO))
        .slice(0, 6),
    [state.transactions, selectedMonth]
  );

  const pendingSplitsCount = useMemo(() => {
    let count = 0;
    for (const tx of state.transactions) {
      if (!tx.splits?.length) continue;
      for (const s of tx.splits) {
        if (!s.paid) count += 1;
      }
    }
    return count;
  }, [state.transactions]);

  const categoryMap = useMemo(
    () => new Map(state.categories.map((c) => [c.id, c])),
    [state.categories]
  );

  const balanceParts = splitBRLDisplay(monthSummary.totalBalanceCents);

  return (
    <div className="space-y-7">
      {/* Cabeçalho enxuto com saudação e seletor de mês */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#737a72]">{greeting},</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3f4f2]">
            {state.userName}
          </h1>
        </div>

        <div className="inline-flex items-center self-start rounded-full border border-[#262825] bg-[#1a1b19] p-1">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
            aria-label="Mês anterior"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#9ca39b] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[132px] px-3 text-center text-xs font-semibold text-[#f3f4f2]">
            {formatMonthLabel(selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, 1))}
            aria-label="Próximo mês"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#9ca39b] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Hero Card: Saldo geral minimalista */}
      <section className="relative overflow-hidden rounded-[26px] border border-[#262825] bg-[#1a1b19] p-6 sm:p-7">
        {/* Brilho radial sutil verde-esmeralda no canto superior direito */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-[#2f6bff]/16 blur-3xl"
        />

        <div className="relative">
          {/* Topo: label + olho + atalho Contas */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#9ca39b]">
                Saldo geral
              </span>
              <button
                type="button"
                onClick={onToggleHideBalances}
                aria-label={hideBalances ? 'Mostrar valores' : 'Ocultar valores'}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#737a72] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
              >
                {hideBalances ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="inline-flex items-center gap-1 rounded-full bg-[#222421]/90 px-3 py-1.5 text-xs font-medium text-[#9ca39b] transition-colors hover:bg-[#2a2c29] hover:text-[#f3f4f2]"
            >
              <span>Contas</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Valor grande com destaque reais x centavos */}
          <div className="mt-4">
            {hideBalances ? (
              <p className="text-4xl font-bold tracking-tight text-[#f3f4f2] sm:text-5xl">
                R$ ••••••
              </p>
            ) : (
              <p className="flex items-baseline gap-1 font-bold tracking-tight">
                <span className="text-lg font-semibold text-[#737a72] sm:text-xl">
                  {balanceParts.sign}R$
                </span>
                <span className="text-4xl text-[#f3f4f2] sm:text-5xl">
                  {balanceParts.integer}
                </span>
                <span className="text-2xl font-semibold text-[#737a72] sm:text-3xl">
                  {balanceParts.decimal}
                </span>
              </p>
            )}
          </div>

          {/* Mini resumo do mês (Receitas & Despesas) limpo */}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#262825] pt-4">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2f6bff]/15 text-[#60a5fa]">
                <ArrowDownLeft className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs text-[#737a72]">Entradas</span>
              <span className="text-xs font-semibold text-[#60a5fa]">
                {maskValue(monthSummary.incomeCents)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e05260]/15 text-[#f06573]">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs text-[#737a72]">Saídas</span>
              <span className="text-xs font-semibold text-[#f06573]">
                {maskValue(monthSummary.expenseCents)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4 botões circulares de ação rápida */}
      <section aria-label="Ações rápidas" className="grid grid-cols-4 gap-3 sm:gap-5">
        <button
          type="button"
          onClick={onOpenNewTransaction}
          className="group flex flex-col items-center gap-2.5"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2f6bff] text-[#111210] shadow-lg shadow-[#2f6bff]/20 transition-transform group-hover:scale-105 group-active:scale-95">
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </span>
          <span className="text-xs font-medium text-[#f3f4f2]">Lançar</span>
        </button>

        <button
          type="button"
          onClick={onOpenSplits}
          className="group flex flex-col items-center gap-2.5"
        >
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full border border-[#2a2c29] bg-[#1a1b19] text-[#f3f4f2] transition-all group-hover:border-[#2f6bff]/40 group-hover:bg-[#222421] group-active:scale-95">
            <Users className="h-5 w-5" />
            {pendingSplitsCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2f6bff] px-1 text-[10px] font-bold text-[#111210]">
                {pendingSplitsCount}
              </span>
            )}
          </span>
          <span className="text-xs font-medium text-[#9ca39b] group-hover:text-[#f3f4f2]">
            Cobrar
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenImport}
          className="group flex flex-col items-center gap-2.5"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#2a2c29] bg-[#1a1b19] text-[#f3f4f2] transition-all group-hover:border-[#2f6bff]/40 group-hover:bg-[#222421] group-active:scale-95">
            <Upload className="h-5 w-5" />
          </span>
          <span className="text-xs font-medium text-[#9ca39b] group-hover:text-[#f3f4f2]">
            Importar
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAiAssistant}
          className="group flex flex-col items-center gap-2.5"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#2a2c29] bg-[#1a1b19] text-[#60a5fa] transition-all group-hover:border-[#2f6bff]/50 group-hover:bg-[#222421] group-active:scale-95">
            <Sparkles className="h-5 w-5" />
          </span>
          <span className="text-xs font-medium text-[#9ca39b] group-hover:text-[#f3f4f2]">
            Consultor IA
          </span>
        </button>
      </section>

      {/* Grid Inferior: Lançamentos recentes + Contas e Cartões */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Lançamentos recentes */}
        <section className="rounded-[24px] border border-[#262825] bg-[#1a1b19] p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between pb-4">
            <h2 className="text-base font-bold text-[#f3f4f2]">
              Lançamentos recentes
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-semibold text-[#60a5fa] transition-colors hover:text-[#2f6bff]"
            >
              Ver todos
            </button>
          </div>

          {monthTransactions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#737a72]">
                Nenhum lançamento neste mês.
              </p>
              <button
                type="button"
                onClick={onOpenNewTransaction}
                className="mt-3 rounded-full border border-[#2f6bff]/50 bg-[#2f6bff]/10 px-4 py-2 text-xs font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/20"
              >
                Adicionar lançamento
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#242623]">
              {monthTransactions.map((tx) => {
                const cat = categoryMap.get(tx.categoryId);
                const isIncome = tx.type === 'income';
                return (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                        style={{
                          backgroundColor: `${cat?.color ?? '#64748B'}1f`,
                          color: cat?.color ?? '#9ca39b',
                        }}
                      >
                        <CategoryIcon icon={cat?.icon ?? 'circle-ellipsis'} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#f3f4f2]">
                          {tx.description}
                          {tx.totalInstallments && tx.totalInstallments > 1 && (
                            <span className="ml-1.5 rounded-md bg-[#222421] px-1.5 py-0.5 text-[10px] font-medium text-[#9ca39b]">
                              {tx.installmentNumber}/{tx.totalInstallments}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#737a72]">
                          {cat?.name ?? 'Outros'} •{' '}
                          {tx.dateISO.slice(8, 10)}/{tx.dateISO.slice(5, 7)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`text-sm font-bold ${
                          isIncome ? 'text-[#60a5fa]' : 'text-[#f3f4f2]'
                        }`}
                      >
                        {isIncome ? '+' : '-'} {maskValue(tx.amountCents)}
                      </span>
                      {onEditTransaction && (
                        <button
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          aria-label={`Editar ${tx.description}`}
                          title="Editar lançamento"
                          className="rounded-full p-1.5 text-[#737a72] transition-colors hover:bg-[#2f6bff]/15 hover:text-[#60a5fa]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onTogglePaid(tx.id)}
                        title={tx.paid ? 'Pago/Recebido' : 'Pendente'}
                        className={`rounded-full p-1 transition-colors ${
                          tx.paid
                            ? 'text-[#60a5fa]/80 hover:bg-[#2f6bff]/15'
                            : 'text-amber-400 hover:bg-amber-400/15'
                        }`}
                      >
                        {tx.paid ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Clock className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Resumo enxuto de Contas e Cartões */}
        <section className="rounded-[24px] border border-[#262825] bg-[#1a1b19] p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between pb-4">
            <h2 className="text-base font-bold text-[#f3f4f2]">
              Contas e cartões
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="text-xs font-semibold text-[#60a5fa] transition-colors hover:text-[#2f6bff]"
            >
              Gerenciar
            </button>
          </div>

          <div className="space-y-5">
            {/* Contas */}
            <div>
              <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#737a72]">
                Contas
              </p>
              {state.accounts.length === 0 ? (
                <p className="text-xs text-[#737a72]">
                  Nenhuma conta cadastrada.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {state.accounts.map((acc) => (
                    <li
                      key={acc.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
                          style={{ backgroundColor: acc.color }}
                        >
                          {acc.type === 'wallet' ? (
                            <Wallet className="h-4 w-4" />
                          ) : (
                            <Landmark className="h-4 w-4" />
                          )}
                        </span>
                        <span className="truncate text-sm font-medium text-[#f3f4f2]">
                          {acc.name}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 text-sm font-semibold ${
                          acc.balanceCents < 0
                            ? 'text-[#f06573]'
                            : 'text-[#60a5fa]'
                        }`}
                      >
                        {maskValue(acc.balanceCents)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Cartões */}
            <div className="border-t border-[#242623] pt-4">
              <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#737a72]">
                Faturas do mês
              </p>
              {monthSummary.cardInvoices.length === 0 ? (
                <p className="text-xs text-[#737a72]">
                  Nenhum cartão cadastrado.
                </p>
              ) : (
                <ul className="space-y-3">
                  {monthSummary.cardInvoices.map((card) => (
                    <li key={card.cardId} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
                            style={{ backgroundColor: card.color }}
                          >
                            <CreditCardIcon className="h-4 w-4" />
                          </span>
                          <span className="truncate text-sm font-medium text-[#f3f4f2]">
                            {card.cardName}
                          </span>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-[#f06573]">
                          {maskValue(card.invoiceCents)}
                        </span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-[#222421]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, card.usagePercentage)}%`,
                            backgroundColor:
                              card.usagePercentage > 85 ? '#e05260' : card.color,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
