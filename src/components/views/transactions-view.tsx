'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { FinanceState, Transaction } from '@/types/finance';
import {
  formatBRL,
  formatMonthLabel,
  shiftMonth,
} from '@/lib/finance-utils';
import { CategoryIcon } from '@/components/category-icon';

interface TransactionsViewProps {
  state: FinanceState;
  selectedMonth: string;
  onChangeMonth: (month: string) => void;
  hideBalances: boolean;
  onTogglePaid: (txId: string) => void;
  onDeleteTransaction: (txId: string) => void;
  onEditTransaction?: (tx: Transaction) => void;
  onOpenNewTransaction: () => void;
  onOpenImport?: () => void;
}

type TypeFilter = 'all' | 'income' | 'expense';

export function TransactionsView({
  state,
  selectedMonth,
  onChangeMonth,
  hideBalances,
  onTogglePaid,
  onDeleteTransaction,
  onEditTransaction,
  onOpenNewTransaction,
  onOpenImport,
}: TransactionsViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const categoryMap = useMemo(
    () => new Map(state.categories.map((c) => [c.id, c])),
    [state.categories]
  );
  const accountMap = useMemo(
    () => new Map(state.accounts.map((a) => [a.id, a])),
    [state.accounts]
  );
  const cardMap = useMemo(
    () => new Map(state.creditCards.map((c) => [c.id, c])),
    [state.creditCards]
  );

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return state.transactions
      .filter((tx) => tx.competenceMonth === selectedMonth)
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) {
          return false;
        }
        if (query) {
          const catName = categoryMap.get(tx.categoryId)?.name.toLowerCase() ?? '';
          return (
            tx.description.toLowerCase().includes(query) ||
            catName.includes(query)
          );
        }
        return true;
      })
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [state.transactions, selectedMonth, typeFilter, categoryFilter, search, categoryMap]);

  const maskValue = (cents: number) =>
    hideBalances ? 'R$ ••••••' : formatBRL(cents);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'income') income += tx.amountCents;
      else if (tx.type === 'expense') expense += tx.amountCents;
    }
    return { income, expense, balance: income - expense };
  }, [filteredTransactions]);

  const prevMonthLabel = formatMonthLabel(shiftMonth(selectedMonth, -1)).split(' ')[0];
  const nextMonthLabel = formatMonthLabel(shiftMonth(selectedMonth, 1)).split(' ')[0];

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3f4f2]">
            Lançamentos
          </h1>
          <p className="text-sm text-[#9ca39b]">
            Fluxo de caixa, receitas, despesas e parcelas de cartão.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenImport && (
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f6bff]/60 bg-[#1a1b19] px-3.5 py-2 text-xs font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/15"
            >
              <Upload className="h-4 w-4" />
              <span>Importar extrato CSV/OFX</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#e05260] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c9414f]"
          >
            <Plus className="h-4 w-4" />
            <span>Novo</span>
          </button>
        </div>
      </div>

      {/* Seletor de mês estilo pílula central (Organizze Dark) */}
      <div className="flex items-center justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#2a2c29] bg-[#1a1b19] px-2 py-1.5">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
            aria-label="Mês anterior"
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[#737a72] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{prevMonthLabel}</span>
          </button>

          <span className="min-w-[144px] rounded-full bg-[#2f6bff]/15 px-4 py-1.5 text-center text-sm font-bold text-[#60a5fa] ring-1 ring-[#2f6bff]/40">
            {formatMonthLabel(selectedMonth)}
          </span>

          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, 1))}
            aria-label="Próximo mês"
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[#737a72] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
          >
            <span className="hidden sm:inline">{nextMonthLabel}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Barra de resumo (Entradas | Saídas | Saldo) */}
      <div className="grid grid-cols-3 divide-x divide-[#2a2c29] rounded-2xl border border-[#2a2c29] bg-[#1a1b19] py-3.5">
        <div className="px-3 text-center sm:px-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#737a72]">
            Entradas
          </p>
          <p className="mt-1 text-sm font-bold text-[#60a5fa] sm:text-base">
            {maskValue(totals.income)}
          </p>
        </div>
        <div className="px-3 text-center sm:px-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#737a72]">
            Saídas
          </p>
          <p className="mt-1 text-sm font-bold text-[#f06573] sm:text-base">
            {maskValue(totals.expense)}
          </p>
        </div>
        <div className="px-3 text-center sm:px-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#737a72]">
            Saldo
          </p>
          <p
            className={`mt-1 text-sm font-bold sm:text-base ${
              totals.balance >= 0 ? 'text-[#f3f4f2]' : 'text-[#f06573]'
            }`}
          >
            {maskValue(totals.balance)}
          </p>
        </div>
      </div>

      {/* Barra de filtros */}
      <div className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Busca */}
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737a72]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar descrição ou categoria..."
              className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] py-2 pl-9 pr-3 text-sm text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
            />
          </div>

          {/* Tipo */}
          <div className="flex rounded-xl border border-[#2a2c29] bg-[#222421] p-1 md:col-span-4">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'income', label: 'Receitas' },
                { id: 'expense', label: 'Despesas' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTypeFilter(opt.id)}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                  typeFilter === opt.id
                    ? 'bg-[#2f6bff] text-[#111210]'
                    : 'text-[#9ca39b] hover:text-[#f3f4f2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Categoria */}
          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
            >
              <option value="all">Todas categorias</option>
              {state.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#2a2c29] pt-2.5 text-xs text-[#737a72]">
          <span>{filteredTransactions.length} lançamento(s) encontrado(s)</span>
        </div>
      </div>

      {/* Lista de lançamentos */}
      <div className="overflow-hidden rounded-2xl border border-[#2a2c29] bg-[#1a1b19]">
        {filteredTransactions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#9ca39b]">
              Nenhum lançamento corresponde aos filtros selecionados.
            </p>
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="mt-3 rounded-xl border border-[#2f6bff]/70 bg-[#2f6bff]/10 px-4 py-2 text-xs font-semibold text-[#60a5fa] hover:bg-[#2f6bff]/20"
            >
              Criar lançamento
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#2a2c29]">
            {filteredTransactions.map((tx) => {
              const cat = categoryMap.get(tx.categoryId);
              const acc = tx.accountId ? accountMap.get(tx.accountId) : undefined;
              const card = tx.creditCardId
                ? cardMap.get(tx.creditCardId)
                : undefined;
              const isIncome = tx.type === 'income';
              const originLabel = card
                ? `Cartão ${card.name}`
                : acc
                  ? acc.name
                  : tx.paymentMethod.toUpperCase();

              return (
                <li
                  key={tx.id}
                  className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#222421]/60 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: `${cat?.color ?? '#64748B'}22`,
                        color: cat?.color ?? '#9ca39b',
                      }}
                    >
                      <CategoryIcon icon={cat?.icon ?? 'circle-ellipsis'} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-[#f3f4f2]">
                          {tx.description}
                        </p>
                        {tx.totalInstallments && tx.totalInstallments > 1 && (
                          <span className="rounded-md bg-[#2f6bff]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#60a5fa]">
                            {tx.installmentNumber}/{tx.totalInstallments}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#737a72]">
                        {originLabel} • {cat?.name ?? 'Outros'} •{' '}
                        {tx.dateISO.split('-').reverse().join('/')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <div className="text-right">
                      <span
                        className={`block text-sm font-bold ${
                          isIncome ? 'text-[#60a5fa]' : 'text-[#f06573]'
                        }`}
                      >
                        {isIncome ? '+' : '-'} {maskValue(tx.amountCents)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTogglePaid(tx.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                          tx.paid
                            ? 'bg-[#2f6bff]/15 text-[#60a5fa] hover:bg-[#2f6bff]/25'
                            : 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                        }`}
                      >
                        {tx.paid ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>pago</span>
                          </>
                        ) : (
                          <>
                            <Clock className="h-3.5 w-3.5" />
                            <span>pendente</span>
                          </>
                        )}
                      </button>

                      {onEditTransaction && (
                        <button
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          aria-label={`Editar ${tx.description}`}
                          title="Editar lançamento"
                          className="rounded-lg p-1.5 text-[#737a72] transition-colors hover:bg-[#2f6bff]/15 hover:text-[#60a5fa]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeleteTransaction(tx.id)}
                        aria-label={`Excluir ${tx.description}`}
                        className="rounded-lg p-1.5 text-[#737a72] transition-colors hover:bg-[#e05260]/15 hover:text-[#f06573]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
