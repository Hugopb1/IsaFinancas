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
    hideBalances ? 'R$ â€¢â€¢â€¢â€¢â€¢â€¢' : formatBRL(cents);

  const categoryMap = useMemo(
    () => new Map(state.categories.map((c) => [c.id, c])),
    [state.categories]
  );

  // Ãšltimos 4 meses atÃ© o mÃªs selecionado para o grÃ¡fico de barras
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

  // Dados para o grÃ¡fico de rosca
  const categoryPieData = useMemo(() => {
    const totalExpenses = monthSummary.expenseCents;
    return monthSummary.byCategory
      .filter((item) => item.totalCents > 0)
      .map((item) => {
        const cat = categoryMap.get(item.categoryId);
        const exactPct =
          totalExpenses > 0
            ? ((item.totalCents / totalExpenses) * 100).toFixed(2)
            : '0.00';
        return {
          categoryId: item.categoryId,
          name: item.categoryName,
          icon: cat?.icon ?? 'circle-ellipsis',
          value: Math.round(item.totalCents / 100),
          totalCents: item.totalCents,
          color: item.color,
          percentageStr: `${exactPct}%`,
        };
      });
  }, [monthSummary.byCategory, monthSummary.expenseCents, categoryMap]);

  // Lista completa de categorias de despesa com metas / limites de gastos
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
        const availableCents = Math.max(0, limitCents - spentCents);
        const pct =
          limitCents > 0
            ? Math.round((spentCents / limitCents) * 1000) / 10
            : 0;
        return {
          category: cat,
          spentCents,
          limitCents,
          availableCents,
          percentage: pct,
        };
      })
      .sort((a, b) => b.limitCents - a.limitCents || b.spentCents - a.spentCents);
  }, [state.categories, state.budgets, monthSummary.byCategory, selectedMonth]);

  const budgetTotals = useMemo(() => {
    let totalLimitCents = 0;
    let totalSpentWithinBudgetCents = 0;
    for (const item of expenseCategoriesWithBudget) {
      if (item.limitCents > 0) {
        totalLimitCents += item.limitCents;
        totalSpentWithinBudgetCents += item.spentCents;
      }
    }
    const totalAvailableCents = totalLimitCents - totalSpentWithinBudgetCents;
    return {
      totalLimitCents,
      totalSpentWithinBudgetCents,
      totalAvailableCents,
    };
  }, [expenseCategoriesWithBudget]);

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
      {/* CabeÃ§alho */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3f4f2]">
            RelatÃ³rios e limites
          </h1>
          <p className="text-sm text-[#9ca39b]">
            Despesas por categoria, limites de gastos e balanÃ§o mensal.
          </p>
        </div>

        <div className="inline-flex items-center self-start rounded-full border border-[#2a2c29] bg-[#1a1b19] p-1">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
            aria-label="MÃªs anterior"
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
            aria-label="PrÃ³ximo mÃªs"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#9ca39b] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* GrÃ¡ficos */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* GrÃ¡fico de Rosca: Despesas por Categoria (estilo Organizze Dark) */}
        <section className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-5 lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#f3f4f2]">
              Despesas por categoria
            </h2>
            <p className="text-xs text-[#737a72]">
              DistribuiÃ§Ã£o em {formatMonthLabel(selectedMonth)}
            </p>
          </div>

          {categoryPieData.length === 0 ? (
            <div className="flex h-72 items-center justify-center text-sm text-[#737a72]">
              Nenhuma despesa registrada neste mÃªs.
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
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      stroke="#1a1b19"
                      strokeWidth={2}
                    >
                      {categoryPieData.map((entry) => (
                        <Cell key={entry.categoryId} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) =>
                        hideBalances
                          ? 'R$ â€¢â€¢â€¢â€¢â€¢â€¢'
                          : `R$ ${Number(value ?? 0).toLocaleString('pt-BR')}`
                      }
                      contentStyle={{
                        backgroundColor: '#1a1b19',
                        borderRadius: '12px',
                        border: '1px solid #2a2c29',
                        color: '#f3f4f2',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#f3f4f2' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Lista de categorias com Ã­cone circular colorido, valor e percentual + Total */}
              <div className="mt-4 divide-y divide-[#2a2c29]">
                {categoryPieData.map((item) => (
                  <div
                    key={item.categoryId}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: `${item.color}22`,
                          color: item.color,
                        }}
                      >
                        <CategoryIcon icon={item.icon} />
                      </span>
                      <span className="truncate text-sm font-medium text-[#f3f4f2]">
                        {item.name}
                      </span>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-[#f3f4f2]">
                        {maskValue(item.totalCents)}
                      </p>
                      <p className="text-[11px] font-medium text-[#737a72]">
                        {item.percentageStr}
                      </p>
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between pt-3">
                  <span className="text-sm font-bold text-[#9ca39b]">Total</span>
                  <span className="text-base font-bold text-[#f06573]">
                    {maskValue(monthSummary.expenseCents)}
                  </span>
                </div>
              </div>
            </>
          )}
        </section>

        {/* GrÃ¡fico de Barras: BalanÃ§o (Receitas vs Despesas) */}
        <section className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#f3f4f2]">
                BalanÃ§o: Receitas vs Despesas
              </h2>
              <p className="text-xs text-[#737a72]">Ãšltimos 4 meses (em R$)</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-[#9ca39b]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2f6bff]" />
                Receitas
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#e05260]" />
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
                  stroke="#2a2c29"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#9ca39b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#9ca39b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#222421' }}
                  formatter={(value) =>
                    hideBalances
                      ? 'R$ â€¢â€¢â€¢â€¢â€¢â€¢'
                      : `R$ ${Number(value ?? 0).toLocaleString('pt-BR')}`
                  }
                  contentStyle={{
                    backgroundColor: '#1a1b19',
                    borderRadius: '12px',
                    border: '1px solid #2a2c29',
                    color: '#f3f4f2',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#f3f4f2' }}
                />
                <Bar
                  dataKey="Receitas"
                  fill="#2f6bff"
                  radius={[6, 6, 0, 0]}
                  barSize={26}
                />
                <Bar
                  dataKey="Despesas"
                  fill="#e05260"
                  radius={[6, 6, 0, 0]}
                  barSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Limites de gastos por categoria (estilo Organizze Dark) */}
      <section className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-5">
        <div className="mb-4 flex flex-col gap-3 border-b border-[#2a2c29] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-[#f3f4f2]">
              Limites de gastos
            </h2>
            <p className="text-xs text-[#737a72]">
              Acompanhe quanto ainda tem disponÃ­vel em cada categoria no mÃªs.
            </p>
          </div>

          {budgetTotals.totalLimitCents > 0 && (
            <div className="rounded-xl border border-[#2653c4]/50 bg-[#2f6bff]/10 px-4 py-2 text-left sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9ca39b]">
                Total disponÃ­vel
              </p>
              <p
                className={`text-base font-bold ${
                  budgetTotals.totalAvailableCents >= 0
                    ? 'text-[#60a5fa]'
                    : 'text-[#f06573]'
                }`}
              >
                {maskValue(budgetTotals.totalAvailableCents)}
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {expenseCategoriesWithBudget.map(
            ({ category, spentCents, limitCents, availableCents, percentage }) => {
              const isEditing = editingCatId === category.id;
              const isOver = limitCents > 0 && spentCents > limitCents;
              const barPct = limitCents > 0 ? Math.min(100, percentage) : 0;

              return (
                <div
                  key={category.id}
                  className="rounded-xl border border-[#2a2c29] bg-[#222421]/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: `${category.color}22`,
                          color: category.color,
                        }}
                      >
                        <CategoryIcon icon={category.icon} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#f3f4f2]">
                          {category.name}
                        </p>
                        {limitCents > 0 ? (
                          <p className="text-xs text-[#9ca39b]">
                            DisponÃ­vel{' '}
                            <strong
                              className={
                                isOver ? 'text-[#f06573]' : 'text-[#60a5fa]'
                              }
                            >
                              {isOver
                                ? `-${maskValue(spentCents - limitCents)}`
                                : maskValue(availableCents)}
                            </strong>{' '}
                            / {maskValue(limitCents)}
                          </p>
                        ) : (
                          <p className="text-xs text-[#737a72]">
                            Gasto: {maskValue(spentCents)} â€¢ Sem limite definido
                          </p>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={budgetInput}
                          onChange={(e) => setBudgetInput(e.target.value)}
                          placeholder="0,00"
                          className="w-24 rounded-lg border border-[#2f6bff] bg-[#1a1b19] px-2 py-1 text-xs text-[#f3f4f2] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => saveBudget(category.id)}
                          aria-label="Salvar limite"
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2f6bff] text-[#111210] hover:bg-[#2457d6]"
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
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#2a2c29] bg-[#1a1b19] px-2.5 py-1 text-xs font-medium text-[#9ca39b] transition-colors hover:border-[#2f6bff]/50 hover:text-[#60a5fa]"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>{limitCents > 0 ? 'Editar' : 'Definir limite'}</span>
                      </button>
                    )}
                  </div>

                  {limitCents > 0 && (
                    <div className="mt-3">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#111210]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${barPct}%`,
                            backgroundColor: isOver
                              ? '#e05260'
                              : percentage > 80
                                ? '#f59e0b'
                                : '#2f6bff',
                          }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#737a72]">
                        <span>Gasto: {maskValue(spentCents)}</span>
                        <span>{percentage}% usado</span>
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
