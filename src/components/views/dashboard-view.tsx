'use client';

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
  const maskValue = (cents: number) =>
    hideBalances ? 'R$ ••••••' : formatBRL(cents);

  const monthTransactions = state.transactions
    .filter((tx) => tx.competenceMonth === selectedMonth)
    .sort((a, b) => b.dateISO.localeCompare(a.dateISO))
    .slice(0, 6);

  const categoryMap = new Map(state.categories.map((c) => [c.id, c]));

  return (
    <div className="space-y-6">
      {/* Cabeçalho com saudação e seletor de mês */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132348]">
            Olá, {state.userName}!
          </h1>
          <p className="text-sm text-[#52627f]">
            Acompanhe seu saldo, faturas e metas financeiras em tempo real.
          </p>
        </div>

        <div className="inline-flex items-center self-start rounded-xl border border-[#e2e9f4] bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
            aria-label="Mês anterior"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52627f] transition-colors hover:bg-[#f4f7fc] hover:text-[#132348]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[136px] px-3 text-center text-sm font-semibold text-[#132348]">
            {formatMonthLabel(selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, 1))}
            aria-label="Próximo mês"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52627f] transition-colors hover:bg-[#f4f7fc] hover:text-[#132348]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Card azul Saldo Geral com ondas SVG decorativas */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1b52df] via-[#1b52df] to-[#143db3] p-6 text-white shadow-md shadow-[#1b52df]/15">
        {/* Ondas decorativas sutis */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        >
          <path
            d="M0,120 C140,170 280,50 430,110 C510,142 560,125 600,95 L600,180 L0,180 Z"
            fill="#ffffff"
          />
          <path
            d="M0,145 C170,95 310,175 480,120 C540,100 575,112 600,128 L600,180 L0,180 Z"
            fill="#ffffff"
            fillOpacity="0.55"
          />
        </svg>

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-white/80">
                Saldo geral
              </span>
              <button
                type="button"
                onClick={onToggleHideBalances}
                aria-label={hideBalances ? 'Mostrar valores' : 'Ocultar valores'}
                className="rounded-lg bg-white/15 p-1 text-white/90 transition-colors hover:bg-white/25"
              >
                {hideBalances ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            <p className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              {maskValue(monthSummary.totalBalanceCents)}
            </p>
            <p className="mt-1 text-xs text-white/80">
              Soma de {state.accounts.length} conta(s) cadastrada(s)
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#1b52df] shadow-xs transition-colors hover:bg-[#eaf0ff]"
            >
              + Novo lançamento
            </button>
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
            >
              Ver contas
            </button>
          </div>
        </div>
      </section>

      {/* 3 Cards de Resumo */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e2e9f4] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#637593]">
              Receitas
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">
            {maskValue(monthSummary.incomeCents)}
          </p>
          <p className="mt-1 text-xs text-[#637593]">Entradas no mês</p>
        </div>

        <div className="rounded-2xl border border-[#e2e9f4] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#637593]">
              Despesas
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <ArrowDownRight className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">
            {maskValue(monthSummary.expenseCents)}
          </p>
          <p className="mt-1 text-xs text-[#637593]">Saídas e faturas</p>
        </div>

        <div className="rounded-2xl border border-[#e2e9f4] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#637593]">
              Saldo do mês
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#eaf0ff] text-[#1b52df]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`mt-3 text-2xl font-bold ${
              monthSummary.monthBalanceCents >= 0
                ? 'text-[#132348]'
                : 'text-rose-600'
            }`}
          >
            {maskValue(monthSummary.monthBalanceCents)}
          </p>
          <p className="mt-1 text-xs text-[#637593]">Receitas menos despesas</p>
        </div>
      </section>

      {/* Grid principal: Lançamentos recentes + Contas/Cartões & Consultor IA */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Lançamentos recentes */}
        <section className="rounded-2xl border border-[#e2e9f4] bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#e2e9f4] pb-3.5">
            <div>
              <h2 className="text-base font-bold text-[#132348]">
                Lançamentos recentes
              </h2>
              <p className="text-xs text-[#637593]">
                {formatMonthLabel(selectedMonth)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-semibold text-[#1b52df] hover:underline"
            >
              Ver todos
            </button>
          </div>

          {monthTransactions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#52627f]">
                Nenhum lançamento registrado neste mês.
              </p>
              <button
                type="button"
                onClick={onOpenNewTransaction}
                className="mt-3 rounded-xl bg-[#eaf0ff] px-4 py-2 text-xs font-semibold text-[#1b52df]"
              >
                Adicionar primeiro lançamento
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#e2e9f4]">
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
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: `${cat?.color ?? '#64748B'}18`,
                          color: cat?.color ?? '#64748B',
                        }}
                      >
                        <CategoryIcon icon={cat?.icon ?? 'circle-ellipsis'} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#132348]">
                          {tx.description}
                          {tx.totalInstallments && tx.totalInstallments > 1 && (
                            <span className="ml-1.5 rounded-md bg-[#f4f7fc] px-1.5 py-0.5 text-[11px] font-medium text-[#52627f]">
                              {tx.installmentNumber}/{tx.totalInstallments}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#637593]">
                          {cat?.name ?? 'Outros'} •{' '}
                          {tx.dateISO.split('-').reverse().join('/')}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        className={`text-sm font-bold ${
                          isIncome ? 'text-emerald-600' : 'text-[#132348]'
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
                            ? 'text-emerald-600 hover:bg-emerald-50'
                            : 'text-amber-500 hover:bg-amber-50'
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

        {/* Coluna direita: Consultor IA + Contas e Cartões */}
        <div className="space-y-6 lg:col-span-5">
          {/* Card rápido Consultor IA */}
          <section className="rounded-2xl border border-[#1b52df]/20 bg-gradient-to-br from-[#eaf0ff] via-white to-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1b52df] text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#132348]">
                    Consultor IA
                  </h2>
                  <p className="text-xs text-[#52627f]">
                    Diagnóstico inteligente do seu mês
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#1b52df]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1b52df]">
                Grátis
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#52627f]">
              Receba uma análise personalizada sobre seus gastos por categoria,
              uso de cartão de crédito e oportunidades de economia em{' '}
              <strong className="text-[#132348]">
                {formatMonthLabel(selectedMonth)}
              </strong>
              .
            </p>
            <button
              type="button"
              onClick={onOpenAiAssistant}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b52df] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1644bd]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Analisar finanças do mês</span>
            </button>
          </section>

          {/* Resumo de Contas e Cartões */}
          <section className="rounded-2xl border border-[#e2e9f4] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#e2e9f4] pb-3">
              <h2 className="text-base font-bold text-[#132348]">
                Contas e cartões
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('accounts')}
                className="text-xs font-semibold text-[#1b52df] hover:underline"
              >
                Gerenciar
              </button>
            </div>

            <div className="mt-3 space-y-3">
              {state.accounts.slice(0, 3).map((acc) => (
                <div
                  key={acc.id}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: acc.color }}
                    >
                      <Landmark className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="font-medium text-[#132348]">{acc.name}</p>
                      <p className="text-[11px] text-[#637593]">
                        {acc.institution}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold text-[#132348]">
                    {maskValue(acc.balanceCents)}
                  </span>
                </div>
              ))}

              {monthSummary.cardInvoices.length > 0 && (
                <div className="border-t border-[#e2e9f4] pt-3 space-y-2.5">
                  {monthSummary.cardInvoices.map((card) => (
                    <div key={card.cardId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 font-semibold text-[#132348]">
                          <CreditCardIcon
                            className="h-3.5 w-3.5"
                            style={{ color: card.color }}
                          />
                          {card.cardName}
                        </span>
                        <span className="font-semibold text-[#52627f]">
                          Fatura: {maskValue(card.invoiceCents)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f4f7fc]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, card.usagePercentage)}%`,
                            backgroundColor: card.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
