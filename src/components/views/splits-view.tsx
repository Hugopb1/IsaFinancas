'use client';

import { useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileSpreadsheet,
  MessageCircle,
  Plus,
  Users,
} from 'lucide-react';
import type { FinanceState } from '@/types/finance';
import {
  formatBRL,
  formatMonthLabel,
  shiftMonth,
} from '@/lib/finance-utils';

interface SplitsViewProps {
  state: FinanceState;
  selectedMonth: string;
  onChangeMonth: (month: string) => void;
  hideBalances: boolean;
  onToggleSplitPaid: (transactionId: string, splitId: string) => void;
  onMarkPersonSplitsPaid: (personName: string, month?: string) => void;
  onOpenNewTransaction: () => void;
}

interface SplitItemView {
  transactionId: string;
  splitId: string;
  personDisplayName: string;
  dateISO: string;
  competenceMonth: string;
  description: string;
  installmentLabel?: string;
  amountCents: number;
  paid: boolean;
}

interface PersonGroup {
  key: string;
  displayName: string;
  items: SplitItemView[];
  pendingCents: number;
  paidCents: number;
  pendingCount: number;
}

function formatDayMonth(dateISO: string): string {
  const parts = dateISO.split('-');
  if (parts.length !== 3) return dateISO;
  return `${parts[2]}/${parts[1]}`;
}

function formatFullDateBR(dateISO: string): string {
  const parts = dateISO.split('-');
  if (parts.length !== 3) return dateISO;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatCentsForCsv(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}

function escapeCsvCell(value: string): string {
  if (/[;"\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function slugifyFileName(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'pessoa'
  );
}

function downloadCsvFile(rows: SplitItemView[], filename: string) {
  const header = 'Pessoa;Data;DescriÃ§Ã£o;Valor (R$);Status';
  const lines = rows.map((item) => {
    const desc = item.installmentLabel
      ? `${item.description} (${item.installmentLabel})`
      : item.description;
    return [
      escapeCsvCell(item.personDisplayName),
      escapeCsvCell(formatFullDateBR(item.dateISO)),
      escapeCsvCell(desc),
      escapeCsvCell(formatCentsForCsv(item.amountCents)),
      escapeCsvCell(item.paid ? 'Recebido' : 'Pendente'),
    ].join(';');
  });

  const csvContent = '\uFEFF' + [header, ...lines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function buildWhatsAppMessage(
  person: PersonGroup,
  periodLabel: string
): string {
  const targetItems =
    person.pendingCount > 0
      ? person.items.filter((i) => !i.paid)
      : person.items;
  const totalCents = targetItems.reduce((sum, i) => sum + i.amountCents, 0);

  const lines = [
    `Oi ${person.displayName}! Tudo bem? ðŸ˜Š`,
    `Segue o resumo dos gastos divididos (${periodLabel}):`,
    '',
    ...targetItems.map((item) => {
      const parc = item.installmentLabel ? ` (${item.installmentLabel})` : '';
      return `â€¢ ${formatDayMonth(item.dateISO)} â€” ${item.description}${parc}: ${formatBRL(item.amountCents)}`;
    }),
    '',
    `*Total: ${formatBRL(totalCents)}*`,
  ];

  return lines.join('\n');
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function SplitsView({
  state,
  selectedMonth,
  onChangeMonth,
  hideBalances,
  onToggleSplitPaid,
  onMarkPersonSplitsPaid,
  onOpenNewTransaction,
}: SplitsViewProps) {
  const [periodFilter, setPeriodFilter] = useState<'month' | 'all'>('month');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'all'>('pending');

  const maskValue = (cents: number) =>
    hideBalances ? 'R$ â€¢â€¢â€¢â€¢â€¢â€¢' : formatBRL(cents);

  const { allGroups, visibleGroups, totalPendingCents, totalSplitsInApp } =
    useMemo(() => {
      let totalInApp = 0;
      const groupMap = new Map<string, PersonGroup>();

      for (const tx of state.transactions) {
        if (tx.type !== 'expense' || !tx.splits?.length) continue;
        totalInApp += tx.splits.length;

        if (periodFilter === 'month' && tx.competenceMonth !== selectedMonth) {
          continue;
        }

        const installmentLabel =
          tx.totalInstallments && tx.totalInstallments > 1 && tx.installmentNumber
            ? `${tx.installmentNumber}/${tx.totalInstallments}`
            : undefined;

        for (const split of tx.splits) {
          const trimmedName = split.personName.trim();
          const key = trimmedName.toLowerCase();
          if (!key) continue;

          let group = groupMap.get(key);
          if (!group) {
            const niceDisplayName =
              trimmedName === trimmedName.toLowerCase()
                ? trimmedName.charAt(0).toUpperCase() + trimmedName.slice(1)
                : trimmedName;
            group = {
              key,
              displayName: niceDisplayName,
              items: [],
              pendingCents: 0,
              paidCents: 0,
              pendingCount: 0,
            };
            groupMap.set(key, group);
          }

          group.items.push({
            transactionId: tx.id,
            splitId: split.id,
            personDisplayName: group.displayName,
            dateISO: tx.dateISO,
            competenceMonth: tx.competenceMonth,
            description: tx.description,
            installmentLabel,
            amountCents: split.amountCents,
            paid: split.paid,
          });

          if (split.paid) {
            group.paidCents += split.amountCents;
          } else {
            group.pendingCents += split.amountCents;
            group.pendingCount += 1;
          }
        }
      }

      const sortedGroups = Array.from(groupMap.values())
        .map((group) => ({
          ...group,
          items: group.items.sort((a, b) => b.dateISO.localeCompare(a.dateISO)),
        }))
        .sort((a, b) => {
          if (b.pendingCents !== a.pendingCents) {
            return b.pendingCents - a.pendingCents;
          }
          return a.displayName.localeCompare(b.displayName, 'pt-BR');
        });

      const pendingTotal = sortedGroups.reduce(
        (sum, g) => sum + g.pendingCents,
        0
      );

      const filtered =
        statusFilter === 'pending'
          ? sortedGroups
              .map((g) => ({
                ...g,
                items: g.items.filter((i) => !i.paid),
              }))
              .filter((g) => g.items.length > 0)
          : sortedGroups;

      return {
        allGroups: sortedGroups,
        visibleGroups: filtered,
        totalPendingCents: pendingTotal,
        totalSplitsInApp: totalInApp,
      };
    }, [state.transactions, periodFilter, selectedMonth, statusFilter]);

  const allVisibleItems = useMemo(
    () => visibleGroups.flatMap((g) => g.items),
    [visibleGroups]
  );

  const periodLabel =
    periodFilter === 'month'
      ? formatMonthLabel(selectedMonth)
      : 'Todos os meses';

  const handleDownloadAllCsv = () => {
    if (allVisibleItems.length === 0) return;
    const suffix =
      periodFilter === 'month' ? selectedMonth : 'todos-os-meses';
    downloadCsvFile(allVisibleItems, `cobrancas-${suffix}.csv`);
  };

  const handleChargeWhatsApp = (person: PersonGroup) => {
    const message = buildWhatsAppMessage(person, periodLabel);
    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadPersonCsv = (person: PersonGroup) => {
    if (person.items.length === 0) return;
    const slug = slugifyFileName(person.displayName);
    const suffix = periodFilter === 'month' ? `-${selectedMonth}` : '';
    downloadCsvFile(person.items, `cobranca-${slug}${suffix}.csv`);
  };

  return (
    <div className="space-y-6">
      {/* CabeÃ§alho e filtros */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3f4f2]">
            CobranÃ§as
          </h1>
          <p className="mt-0.5 text-sm text-[#737a72]">
            Gastos divididos por pessoa â€” cobre no WhatsApp ou exporte em CSV
          </p>
        </div>

        {periodFilter === 'month' && (
          <div className="inline-flex items-center self-start rounded-full border border-[#2a2c29] bg-[#1a1b19] p-1">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
              aria-label="MÃªs anterior"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#9ca39b] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[132px] px-3 text-center text-sm font-semibold text-[#f3f4f2]">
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
        )}
      </div>

      {/* Barra de filtros limpos */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex rounded-full border border-[#2a2c29] bg-[#1a1b19] p-1">
          <button
            type="button"
            onClick={() => setPeriodFilter('month')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              periodFilter === 'month'
                ? 'bg-[#2f6bff] text-[#111210]'
                : 'text-[#9ca39b] hover:text-[#f3f4f2]'
            }`}
          >
            MÃªs selecionado
          </button>
          <button
            type="button"
            onClick={() => setPeriodFilter('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              periodFilter === 'all'
                ? 'bg-[#2f6bff] text-[#111210]'
                : 'text-[#9ca39b] hover:text-[#f3f4f2]'
            }`}
          >
            Todos os meses
          </button>
        </div>

        <div className="inline-flex rounded-full border border-[#2a2c29] bg-[#1a1b19] p-1">
          <button
            type="button"
            onClick={() => setStatusFilter('pending')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === 'pending'
                ? 'bg-[#2a2c29] text-[#f3f4f2]'
                : 'text-[#9ca39b] hover:text-[#f3f4f2]'
            }`}
          >
            SÃ³ pendentes
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === 'all'
                ? 'bg-[#2a2c29] text-[#f3f4f2]'
                : 'text-[#9ca39b] hover:text-[#f3f4f2]'
            }`}
          >
            Todos
          </button>
        </div>
      </div>

      {/* Card de resumo no topo */}
      <section className="relative overflow-hidden rounded-[24px] border border-[#2a2c29] bg-[#1a1b19] p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#2f6bff]/15 blur-3xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#737a72]">
              Total a receber â€¢ {periodLabel}
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-[#60a5fa] sm:text-4xl">
              {maskValue(totalPendingCents)}
            </p>
            <p className="mt-1 text-xs text-[#737a72]">
              {allGroups.filter((g) => g.pendingCount > 0).length} pessoa(s) com
              pendÃªncias
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadAllCsv}
            disabled={allVisibleItems.length === 0}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#2f6bff]/50 bg-[#2f6bff]/10 px-4 py-2.5 text-xs font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/20 disabled:cursor-not-allowed disabled:opacity-40 sm:self-center"
          >
            <Download className="h-4 w-4" />
            <span>Baixar planilha geral (.csv)</span>
          </button>
        </div>
      </section>

      {/* Lista de cards por pessoa ou estado vazio */}
      {visibleGroups.length === 0 ? (
        <section className="rounded-[24px] border border-[#2a2c29] bg-[#1a1b19] px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#222421] text-[#60a5fa]">
            {allGroups.length > 0 && statusFilter === 'pending' ? (
              <CheckCircle2 className="h-6 w-6" />
            ) : (
              <Users className="h-6 w-6" />
            )}
          </div>

          {allGroups.length > 0 && statusFilter === 'pending' ? (
            <>
              <h2 className="mt-4 text-base font-bold text-[#f3f4f2]">
                Tudo recebido por aqui!
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#737a72]">
                NÃ£o hÃ¡ cobranÃ§as pendentes em {periodLabel}. VocÃª pode alterar o
                filtro para ver os itens jÃ¡ recebidos.
              </p>
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#2a2c29] bg-[#222421] px-4 py-2 text-xs font-semibold text-[#f3f4f2] transition-colors hover:border-[#2f6bff]/40"
              >
                Ver todos os itens
              </button>
            </>
          ) : (
            <>
              <h2 className="mt-4 text-base font-bold text-[#f3f4f2]">
                {totalSplitsInApp > 0 && periodFilter === 'month'
                  ? `Nenhum gasto dividido em ${formatMonthLabel(selectedMonth)}`
                  : 'Nenhum gasto dividido ainda'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#737a72]">
                Ao registrar uma nova despesa, marque a opÃ§Ã£o{' '}
                <strong className="text-[#f3f4f2]">
                  &ldquo;Dividir este gasto com outras pessoas&rdquo;
                </strong>{' '}
                para informar a parte de cada pessoa e cobrar depois pelo
                WhatsApp ou planilha.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenNewTransaction}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2f6bff] px-4 py-2.5 text-xs font-bold text-[#111210] transition-colors hover:bg-[#2457d6]"
                >
                  <Plus className="h-4 w-4" />
                  <span>LanÃ§ar gasto dividido</span>
                </button>
                {totalSplitsInApp > 0 && periodFilter === 'month' && (
                  <button
                    type="button"
                    onClick={() => setPeriodFilter('all')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a2c29] bg-[#222421] px-4 py-2.5 text-xs font-semibold text-[#f3f4f2] transition-colors hover:border-[#2f6bff]/40"
                  >
                    Ver todos os meses
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleGroups.map((person) => (
            <article
              key={person.key}
              className="flex flex-col justify-between rounded-[22px] border border-[#2a2c29] bg-[#1a1b19] p-5"
            >
              <div>
                {/* Topo do card da pessoa */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#2f6bff]/15 text-xs font-bold text-[#60a5fa]">
                      {getInitials(person.displayName)}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-[#f3f4f2]">
                        {person.displayName}
                      </h2>
                      <p className="text-xs text-[#737a72]">
                        {person.pendingCount > 0
                          ? `${person.pendingCount} pendente(s)`
                          : 'Tudo recebido'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    {person.pendingCents > 0 ? (
                      <>
                        <p className="text-xs text-[#737a72]">A receber</p>
                        <p className="text-lg font-bold text-[#60a5fa]">
                          {maskValue(person.pendingCents)}
                        </p>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#2f6bff]/15 px-2.5 py-1 text-xs font-semibold text-[#60a5fa]">
                        <Check className="h-3.5 w-3.5" />
                        Pago
                      </span>
                    )}
                  </div>
                </div>

                {/* Lista de gastos da pessoa */}
                <ul className="mt-4 divide-y divide-[#262825] border-t border-[#262825]">
                  {person.items.map((item) => (
                    <li key={item.splitId}>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleSplitPaid(item.transactionId, item.splitId)
                        }
                        title={
                          item.paid
                            ? 'Clique para marcar como pendente'
                            : 'Clique para marcar como recebido'
                        }
                        className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[#222421]/50"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors ${
                              item.paid
                                ? 'bg-[#2f6bff]/15 text-[#60a5fa]'
                                : 'bg-amber-400/15 text-amber-400'
                            }`}
                          >
                            {item.paid ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`truncate text-sm font-medium ${
                                item.paid
                                  ? 'text-[#737a72] line-through'
                                  : 'text-[#f3f4f2]'
                              }`}
                            >
                              {item.description}
                              {item.installmentLabel && (
                                <span className="ml-1.5 rounded bg-[#222421] px-1.5 py-0.5 text-[10px] text-[#9ca39b] no-underline">
                                  {item.installmentLabel}
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-[#737a72]">
                              {formatDayMonth(item.dateISO)} â€¢{' '}
                              {item.paid ? 'Recebido' : 'Pendente'}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 text-sm font-bold ${
                            item.paid ? 'text-[#737a72]' : 'text-[#f3f4f2]'
                          }`}
                        >
                          {maskValue(item.amountCents)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* AÃ§Ãµes do card */}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#262825] pt-4">
                <button
                  type="button"
                  onClick={() => handleChargeWhatsApp(person)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2f6bff] px-3 py-2 text-xs font-bold text-[#111210] transition-colors hover:bg-[#2457d6]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Cobrar no WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadPersonCsv(person)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-xs font-semibold text-[#f3f4f2] transition-colors hover:border-[#2f6bff]/40"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#60a5fa]" />
                  <span>Planilha (.csv)</span>
                </button>

                {person.pendingCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onMarkPersonSplitsPaid(
                        person.displayName,
                        periodFilter === 'month' ? selectedMonth : undefined
                      )
                    }
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#2f6bff]/35 bg-[#2f6bff]/8 px-3 py-2 text-xs font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/15"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>Marcar tudo como pago</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
