'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { FinanceState } from '@/types/finance';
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
    return { income, expense };
  }, [filteredTransactions]);

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132348]">
            Lançamentos
          </h1>
          <p className="text-sm text-[#52627f]">
            Gerencie receitas, despesas e parcelas de cartão.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-[#e2e9f4] bg-white p-1">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
              aria-label="Mês anterior"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52627f] hover:bg-[#f4f7fc]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[130px] px-2 text-center text-sm font-semibold text-[#132348]">
              {formatMonthLabel(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonth(selectedMonth, 1))}
              aria-label="Próximo mês"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52627f] hover:bg-[#f4f7fc]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {onOpenImport && (
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2e9f4] bg-white px-3.5 py-2 text-sm font-semibold text-[#132348] transition-colors hover:border-[#1b52df]/40 hover:bg-[#eaf0ff]/60 hover:text-[#1b52df]"
            >
              <Upload className="h-4 w-4 text-[#1b52df]" />
              <span>Importar extrato CSV/OFX</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b52df] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#1644bd]"
          >
            <Plus className="h-4 w-4" />
            <span>Novo</span>
          </button>
        </div>
      </div>

      {/* Barra de filtros */}
      <div className="rounded-2xl border border-[#e2e9f4] bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Busca */}
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#637593]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar descrição ou categoria..."
              className="w-full rounded-xl border border-[#e2e9f4] bg-[#f4f7fc]/60 py-2 pl-9 pr-3 text-sm text-[#132348] placeholder:text-[#637593] focus:border-[#1b52df] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Tipo */}
          <div className="flex rounded-xl border border-[#e2e9f4] bg-[#f4f7fc] p-1 md:col-span-4">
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
                    ? 'bg-white text-[#1b52df] shadow-xs'
                    : 'text-[#52627f] hover:text-[#132348]'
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
              className="w-full rounded-xl border border-[#e2e9f4] bg-[#f4f7fc]/60 px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:bg-white focus:outline-none"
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

        {/* Resumo do filtro */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e9f4] pt-3 text-xs text-[#52627f]">
          <span>{filteredTransactions.length} lançamento(s) encontrado(s)</span>
          <div className="flex items-center gap-4">
            <span>
              Receitas:{' '}
              <strong className="text-emerald-600">
                {maskValue(totals.income)}
              </strong>
            </span>
            <span>
              Despesas:{' '}
              <strong className="text-rose-600">
                {maskValue(totals.expense)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Lista de lançamentos */}
      <div className="overflow-hidden rounded-2xl border border-[#e2e9f4] bg-white">
        {filteredTransactions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#52627f]">
              Nenhum lançamento corresponde aos filtros selecionados.
            </p>
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="mt-3 rounded-xl bg-[#eaf0ff] px-4 py-2 text-xs font-semibold text-[#1b52df]"
            >
              Criar lançamento
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#e2e9f4]">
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
                  className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#f4f7fc]/50 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: `${cat?.color ?? '#64748B'}18`,
                        color: cat?.color ?? '#64748B',
                      }}
                    >
                      <CategoryIcon icon={cat?.icon ?? 'circle-ellipsis'} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-[#132348]">
                          {tx.description}
                        </p>
                        {tx.totalInstallments && tx.totalInstallments > 1 && (
                          <span className="rounded-md bg-[#eaf0ff] px-1.5 py-0.5 text-[11px] font-semibold text-[#1b52df]">
                            {tx.installmentNumber}/{tx.totalInstallments}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#637593]">
                        {cat?.name ?? 'Outros'} • {originLabel} •{' '}
                        {tx.dateISO.split('-').reverse().join('/')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span
                      className={`text-sm font-bold ${
                        isIncome ? 'text-emerald-600' : 'text-[#132348]'
                      }`}
                    >
                      {isIncome ? '+' : '-'} {maskValue(tx.amountCents)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTogglePaid(tx.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                          tx.paid
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                        }`}
                      >
                        {tx.paid ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Pago</span>
                          </>
                        ) : (
                          <>
                            <Clock className="h-3.5 w-3.5" />
                            <span>Pendente</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteTransaction(tx.id)}
                        aria-label={`Excluir ${tx.description}`}
                        className="rounded-lg p-1.5 text-[#637593] transition-colors hover:bg-rose-50 hover:text-rose-600"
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
