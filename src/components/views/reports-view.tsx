'use client';

import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import type { FinanceState } from '@/types/finance';
import {
  computeMonthSummary,
  formatBRL,
  formatMonthLabel,
  parseBRLInputToCents,
  shiftMonth,
  type MonthSummary,
} from '@/lib/finance-utils';
import { CategoryIcon } from '@/components/category-icon';

interface ReportsViewProps {
  state: FinanceState;
  selectedMonth: string;
  onChangeMonth: (month: string) => void;
  monthSummary: MonthSummary;
  hideBalances: boolean;
  onUpdateBudget: (categoryId: string, month: string, limitCents: number) => void;
}

export function ReportsView({
  state,
  selectedMonth,
  onChangeMonth,
  monthSummary,
  hideBalances,
  onUpdateBudget,
}: ReportsViewProps) {
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [budgetInput, setBudgetInput] = useState('');

  const maskValue = (cents: number) =>
    hideBalances ? 'R$ ••••••' : formatBRL(cents);

  // Últimos 4 meses até o mês selecionado para o gráfico de barras
  const monthlyBarData = useMemo(() => {
    const offsets = [-3, -2, -1, 0];
    return offsets.map((delta) => {
      const m = shiftMonth(selectedMonth, delta);
      const summary = computeMonthSummary(state, m);
      const shortLabel = formatMonthLabel(m).split(' ')[0].slice(0, 3);
      return {
        month: m,
        name: shortLabel,
        Receitas: Math.round(summary.incomeCents / 100),
        Despesas: Math.round(summary.expenseCents / 100),
      };
    });
  }, [state, selectedMonth]);

  // Dados para o gráfico de rosca
  const categoryPieData = useMemo(() => {
    return monthSummary.byCategory
      .filter((item) => item.totalCents > 0)
      .map((item) => ({
        name: item.categoryName,
        value: Math.round(item.totalCents / 100),
        totalCents: item.totalCents,
        color: item.color,
        percentage: item.percentageOfExpenses,
      }));
  }, [monthSummary.byCategory]);

  // Lista completa de categorias de despesa com metas
  const expenseCategoriesWithBudget = useMemo(() => {
    const summaryMap = new Map(
      monthSummary.byCategory.map((item) => [item.categoryId, item])
    );
    const budgetMap = new Map(
      state.budgets
        .filter((b) => b.month === selectedMonth)
        .map((b) => [b.categoryId, b.limitCents])
    );

    return state.categories
      .filter((cat) => cat.type === 'expense')
      .map((cat) => {
        const summaryItem = summaryMap.get(cat.id);
        const spentCents = summaryItem?.totalCents ?? 0;
        const limitCents = budgetMap.get(cat.id) ?? 0;
        const pct =
          limitCents > 0
            ? Math.round((spentCents / limitCents) * 1000) / 10
            : 0;
        return {
          category: cat,
          spentCents,
          limitCents,
          percentage: pct,
        };
      })
      .sort((a, b) => b.spentCents - a.spentCents);
  }, [state.categories, state.budgets, monthSummary.byCategory, selectedMonth]);

  const startEditingBudget = (categoryId: string, currentLimitCents: number) => {
    setEditingCatId(categoryId);
    setBudgetInput(
      currentLimitCents > 0
        ? (currentLimitCents / 100).toFixed(2).replace('.', ',')
        : ''
    );
  };

  const saveBudget = (categoryId: string) => {
    const cents = parseBRLInputToCents(budgetInput);
    onUpdateBudget(categoryId, selectedMonth, cents);
    setEditingCatId(null);
    setBudgetInput('');
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132348]">
            Relatórios e metas
          </h1>
          <p className="text-sm text-[#52627f]">
            Evolução mensal, distribuição de gastos e orçamento por categoria.
          </p>
        </div>

        <div className="inline-flex items-center self-start rounded-xl border border-[#e2e9f4] bg-white p-1">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
            aria-label="Mês anterior"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52627f] hover:bg-[#f4f7fc]"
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
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52627f] hover:bg-[#f4f7fc]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Gráfico de Barras: Receitas vs Despesas */}
        <section className="rounded-2xl border border-[#e2e9f4] bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#132348]">
                Receitas vs Despesas
              </h2>
              <p className="text-xs text-[#637593]">Últimos 4 meses (em R$)</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-[#52627f]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1b52df]" />
                Receitas
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F43F5E]" />
                Despesas
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyBarData}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e9f4"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#637593', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#637593', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) =>
                    hideBalances
                      ? 'R$ ••••••'
                      : `R$ ${Number(value ?? 0).toLocaleString('pt-BR')}`
                  }
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e9f4',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="Receitas"
                  fill="#1b52df"
                  radius={[6, 6, 0, 0]}
                  barSize={24}
                />
                <Bar
                  dataKey="Despesas"
                  fill="#F43F5E"
                  radius={[6, 6, 0, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Gráfico de Rosca: Gastos por Categoria */}
        <section className="rounded-2xl border border-[#e2e9f4] bg-white p-5 lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#132348]">
              Gastos por categoria
            </h2>
            <p className="text-xs text-[#637593]">
              Distribuição em {formatMonthLabel(selectedMonth)}
            </p>
          </div>

          {categoryPieData.length === 0 ? (
            <div className="flex h-72 items-center justify-center text-sm text-[#637593]">
              Nenhuma despesa registrada neste mês.
            </div>
          ) : (
            <>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {categoryPieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) =>
                        hideBalances
                          ? 'R$ ••••••'
                          : `R$ ${Number(value ?? 0).toLocaleString('pt-BR')}`
                      }
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e9f4',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {categoryPieData.slice(0, 6).map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex items-center gap-1.5 truncate text-[#52627f]">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-semibold text-[#132348]">
                      {item.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Metas / Orçamentos por categoria */}
      <section className="rounded-2xl border border-[#e2e9f4] bg-white p-5">
        <div className="mb-4 border-b border-[#e2e9f4] pb-3">
          <h2 className="text-base font-bold text-[#132348]">
            Orçamentos mensais por categoria
          </h2>
          <p className="text-xs text-[#637593]">
            Defina tetos de gastos para acompanhar sua disciplina financeira.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {expenseCategoriesWithBudget.map(
            ({ category, spentCents, limitCents, percentage }) => {
              const isEditing = editingCatId === category.id;
              const isOver = limitCents > 0 && spentCents > limitCents;
              const barPct = limitCents > 0 ? Math.min(100, percentage) : 0;

              return (
                <div
                  key={category.id}
                  className="rounded-xl border border-[#e2e9f4] bg-[#f4f7fc]/40 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: `${category.color}18`,
                          color: category.color,
                        }}
                      >
                        <CategoryIcon icon={category.icon} />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#132348]">
                          {category.name}
                        </p>
                        <p className="text-xs text-[#637593]">
                          Gasto: {maskValue(spentCents)}
                          {limitCents > 0 &&
                            ` de ${maskValue(limitCents)} (${percentage}%)`}
                        </p>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={budgetInput}
                          onChange={(e) => setBudgetInput(e.target.value)}
                          placeholder="0,00"
                          className="w-24 rounded-lg border border-[#1b52df] bg-white px-2 py-1 text-xs text-[#132348] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => saveBudget(category.id)}
                          aria-label="Salvar meta"
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1b52df] text-white"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          startEditingBudget(category.id, limitCents)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#e2e9f4] bg-white px-2.5 py-1 text-xs font-medium text-[#52627f] hover:border-[#1b52df]/40 hover:text-[#1b52df]"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>{limitCents > 0 ? 'Editar' : 'Definir meta'}</span>
                      </button>
                    )}
                  </div>

                  {limitCents > 0 && (
                    <div className="mt-3">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#e2e9f4]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${barPct}%`,
                            backgroundColor: isOver
                              ? '#EF4444'
                              : percentage > 80
                                ? '#F59E0B'
                                : category.color,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      </section>
    </div>
  );
}
