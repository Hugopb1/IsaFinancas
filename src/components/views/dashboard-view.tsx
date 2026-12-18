'use client';

import { useSyncExternalStore } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard as CreditCardIcon,
  Eye,
  EyeOff,
  Landmark,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { FinanceState } from '@/types/finance';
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
  onNavigate: (tab: NavTab) => void;
  onOpenAiAssistant: () => void;
  onOpenNewTransaction: () => void;
}

const emptySubscribe = () => () => {};

function getClientGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function DashboardView({
  state,
  selectedMonth,
  onChangeMonth,
  monthSummary,
  hideBalances,
  onToggleHideBalances,
  onTogglePaid,
  onNavigate,
  onOpenAiAssistant,
  onOpenNewTransaction,
}: DashboardViewProps) {
  const greeting = useSyncExternalStore(
    emptySubscribe,
    getClientGreeting,
    () => 'Olá'
  );

  const maskValue = (cents: number) =>
    hideBalances ? 'R$ ••••••' : formatBRL(cents);

  const monthTransactions = state.transactions
    .filter((tx) => tx.competenceMonth === selectedMonth)
    .sort((a, b) => b.dateISO.localeCompare(a.dateISO))
    .slice(0, 6);

  const categoryMap = new Map(state.categories.map((c) => [c.id, c]));

  const balanceTextColor =
    monthSummary.totalBalanceCents < 0
      ? 'text-[#f06573]'
      : monthSummary.totalBalanceCents > 0
        ? 'text-[#f3f4f2]'
        : 'text-[#f3f4f2]';

  return (
    <div className="space-y-6">
      {/* Cabeçalho com saudação e seletor de mês */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#737a72]">
            {greeting},
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3f4f2]">
            {state.userName}
          </h1>
        </div>

        <div className="inline-flex items-center self-start rounded-full border border-[#2a2c29] bg-[#1a1b19] p-1">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
            aria-label="Mês anterior"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#9ca39b] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[136px] px-3 text-center text-sm font-semibold text-[#f3f4f2]">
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

      {/* Grid Superior: Card Principal (Saldo geral + Minhas contas) e Meus Cartões */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Card principal: Saldo geral + Minhas contas (estilo Organizze Dark) */}
        <section className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-5 sm:p-6 lg:col-span-7">
          {/* Topo: Saldo geral */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#9ca39b]">
                Saldo geral
              </span>
              <p
                className={`mt-1.5 text-3xl font-bold tracking-tight sm:text-4xl ${balanceTextColor}`}
              >
                {maskValue(monthSummary.totalBalanceCents)}
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleHideBalances}
              aria-label={hideBalances ? 'Mostrar valores' : 'Ocultar valores'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2a2c29] bg-[#222421] text-[#9ca39b] transition-colors hover:border-[#38b46e]/40 hover:text-[#f3f4f2]"
            >
              {hideBalances ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Divisor sutil */}
          <div className="my-5 border-t border-[#2a2c29]" />

          {/* Seção Minhas contas */}
          <div>
            <h2 className="text-sm font-bold text-[#f3f4f2]">Minhas contas</h2>

            {state.accounts.length === 0 ? (
              <p className="mt-3 text-sm text-[#737a72]">
                Nenhuma conta cadastrada ainda.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {state.accounts.map((acc) => (
                  <li
                    key={acc.id}
                    className="flex items-center justify-between gap-3 rounded-xl px-1 py-1 transition-colors hover:bg-[#222421]/60"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: acc.color }}
                      >
                        {acc.type === 'wallet' ? (
                          <Wallet className="h-4 w-4" />
                        ) : (
                          <Landmark className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#f3f4f2]">
                          {acc.name}
                        </p>
                        <p className="truncate text-xs text-[#737a72]">
                          {acc.institution}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-bold ${
                        acc.balanceCents < 0
                          ? 'text-[#f06573]'
                          : 'text-[#4ade80]'
                      }`}
                    >
                      {maskValue(acc.balanceCents)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="mt-5 w-full rounded-xl border border-[#38b46e]/70 bg-transparent py-2.5 text-sm font-semibold text-[#4ade80] transition-colors hover:bg-[#38b46e]/15"
            >
              Gerenciar contas
            </button>
          </div>
        </section>

        {/* Coluna direita superior: Meus cartões + Consultor IA */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Card Meus cartões */}
          <section className="flex flex-1 flex-col justify-between rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#f3f4f2]">
                  Meus cartões
                </h2>
                <span className="text-xs text-[#737a72]">
                  {formatMonthLabel(selectedMonth)}
                </span>
              </div>

              {monthSummary.cardInvoices.length === 0 ? (
                <div className="mt-6 flex flex-col items-center justify-center py-4 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#222421] text-[#38b46e]">
                    <CreditCardIcon className="h-6 w-6" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[#f3f4f2]">
                    Acompanhe suas faturas
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-[#737a72]">
                    Cadastre seus cartões de crédito para controlar limites e
                    parcelamentos sem surpresas.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {monthSummary.cardInvoices.map((card) => (
                    <div key={card.cardId} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                            style={{ backgroundColor: card.color }}
                          >
                            <CreditCardIcon className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-[#f3f4f2]">
                              {card.cardName}
                            </p>
                            <p className="text-[11px] text-[#737a72]">
                              Fecha dia {card.closingDay} • Vence dia{' '}
                              {card.dueDay}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-[#f06573]">
                            {maskValue(card.invoiceCents)}
                          </p>
                          <p className="text-[11px] text-[#737a72]">
                            Disp. {maskValue(card.availableLimitCents)}
                          </p>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#222421]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, card.usagePercentage)}%`,
                            backgroundColor:
                              card.usagePercentage > 85 ? '#e05260' : card.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="mt-5 w-full rounded-xl border border-[#38b46e]/70 bg-transparent py-2.5 text-sm font-semibold text-[#4ade80] transition-colors hover:bg-[#38b46e]/15"
            >
              Gerenciar cartões
            </button>
          </section>
        </div>
      </div>

      {/* Card Resumo do mês (Entradas x Saídas) + Saldo do mês */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#9ca39b]">
              Receitas
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38b46e]/15 text-[#4ade80]">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#4ade80]">
            {maskValue(monthSummary.incomeCents)}
          </p>
          <p className="mt-1 text-xs text-[#737a72]">Entradas no mês</p>
        </div>

        <div className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#9ca39b]">
              Despesas
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e05260]/15 text-[#f06573]">
              <ArrowDownRight className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#f06573]">
            {maskValue(monthSummary.expenseCents)}
          </p>
          <p className="mt-1 text-xs text-[#737a72]">Saídas e faturas</p>
        </div>

        <div className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#9ca39b]">
              Balanço do mês
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#222421] text-[#f3f4f2]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`mt-3 text-2xl font-bold ${
              monthSummary.monthBalanceCents >= 0
                ? 'text-[#4ade80]'
                : 'text-[#f06573]'
            }`}
          >
            {maskValue(monthSummary.monthBalanceCents)}
          </p>
          <p className="mt-1 text-xs text-[#737a72]">Receitas menos despesas</p>
        </div>
      </section>

      {/* Grid Inferior: Lançamentos recentes + Consultor IA compacto */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Lançamentos recentes */}
        <section className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-5 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#2a2c29] pb-3.5">
            <div>
              <h2 className="text-base font-bold text-[#f3f4f2]">
                Lançamentos recentes
              </h2>
              <p className="text-xs text-[#737a72]">
                {formatMonthLabel(selectedMonth)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-semibold text-[#4ade80] hover:underline"
            >
              Ver todos
            </button>
          </div>

          {monthTransactions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#9ca39b]">
                Nenhum lançamento registrado neste mês.
              </p>
              <button
                type="button"
                onClick={onOpenNewTransaction}
                className="mt-3 rounded-xl border border-[#38b46e]/70 bg-[#38b46e]/10 px-4 py-2 text-xs font-semibold text-[#4ade80] hover:bg-[#38b46e]/20"
              >
                Adicionar primeiro lançamento
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#2a2c29]">
              {monthTransactions.map((tx) => {
                const cat = categoryMap.get(tx.categoryId);
                const isIncome = tx.type === 'income';
                return (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: `${cat?.color ?? '#64748B'}22`,
                          color: cat?.color ?? '#9ca39b',
                        }}
                      >
                        <CategoryIcon icon={cat?.icon ?? 'circle-ellipsis'} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#f3f4f2]">
                          {tx.description}
                          {tx.totalInstallments && tx.totalInstallments > 1 && (
                            <span className="ml-1.5 rounded-md bg-[#222421] px-1.5 py-0.5 text-[11px] font-medium text-[#9ca39b]">
                              {tx.installmentNumber}/{tx.totalInstallments}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#737a72]">
                          {cat?.name ?? 'Outros'} •{' '}
                          {tx.dateISO.split('-').reverse().join('/')}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        className={`text-sm font-bold ${
                          isIncome ? 'text-[#4ade80]' : 'text-[#f06573]'
                        }`}
                      >
                        {isIncome ? '+' : '-'} {maskValue(tx.amountCents)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onTogglePaid(tx.id)}
                        title={tx.paid ? 'Pago/Recebido' : 'Pendente'}
                        className={`rounded-lg p-1 transition-colors ${
                          tx.paid
                            ? 'text-[#4ade80] hover:bg-[#38b46e]/15'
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

        {/* Card compacto Consultor IA */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#2e7d52]/60 bg-gradient-to-br from-[#38b46e]/12 via-[#1a1b19] to-[#1a1b19] p-5 lg:col-span-4">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#38b46e] text-[#111210]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#f3f4f2]">
                    Consultor IA
                  </h2>
                  <p className="text-xs text-[#9ca39b]">
                    Diagnóstico do mês
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#38b46e]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#4ade80]">
                Grátis
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#9ca39b]">
              Receba uma análise personalizada sobre seus gastos por categoria,
              uso de cartão e oportunidades de economia em{' '}
              <strong className="text-[#f3f4f2]">
                {formatMonthLabel(selectedMonth)}
              </strong>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAiAssistant}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#38b46e] px-4 py-2.5 text-xs font-bold text-[#111210] transition-colors hover:bg-[#2fa05f]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Analisar finanças do mês</span>
          </button>
        </section>
      </div>
    </div>
  );
}
