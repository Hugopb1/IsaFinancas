import type {
  CreditCard,
  FinanceState,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '@/types/finance';

const PT_BR_MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

/**
 * Formata um valor em centavos para moeda brasileira (ex: 1842690 -> "R$ 18.426,90").
 */
export function formatBRL(cents: number): string {
  const normalized = Object.is(cents, -0) || cents === 0 ? 0 : cents;
  return brlFormatter.format(normalized / 100);
}

/**
 * Converte uma string digitada pelo usuário (ex: "R$ 1.250,90", "89,90", "45.50") em centavos inteiros.
 */
export function parseBRLInputToCents(input: string): number {
  const trimmed = input.trim();
  if (!trimmed) return 0;

  const isNegative = trimmed.startsWith('-');
  const cleaned = trimmed.replace(/[^\d.,]/g, '');
  if (!cleaned) return 0;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');

  let normalized = cleaned;

  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      // Formato PT-BR: 1.234,56
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // Formato US: 1,234.56
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    normalized = cleaned.replace(',', '.');
  } else if (lastDot !== -1) {
    // Se houver múltiplos pontos ou padrão de milhar exato (ex: 1.200), remove os pontos
    const dotParts = cleaned.split('.');
    if (dotParts.length > 2 || (dotParts.length === 2 && dotParts[1].length === 3)) {
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed)) return 0;

  const cents = Math.round(parsed * 100);
  return isNegative ? -cents : cents;
}

/**
 * Desloca um mês no formato YYYY-MM por `delta` meses.
 */
export function shiftMonth(month: string, delta: number): string {
  const [yearStr, monthStr] = month.split('-');
  const year = Number.parseInt(yearStr, 10);
  const monthNum = Number.parseInt(monthStr, 10);

  if (!Number.isFinite(year) || !Number.isFinite(monthNum)) {
    return month;
  }

  const totalMonths = year * 12 + (monthNum - 1) + delta;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12 + 1;

  return `${targetYear}-${String(targetMonth).padStart(2, '0')}`;
}

/**
 * Formata "YYYY-MM" para rótulo legível em português (ex: "2026-11" -> "Novembro 2026").
 */
export function formatMonthLabel(month: string): string {
  const [yearStr, monthStr] = month.split('-');
  const year = Number.parseInt(yearStr, 10);
  const monthIndex = Number.parseInt(monthStr, 10) - 1;

  if (!Number.isFinite(year) || monthIndex < 0 || monthIndex > 11) {
    return month;
  }

  return `${PT_BR_MONTHS[monthIndex]} ${year}`;
}

/**
 * Determina o mês da fatura (YYYY-MM) de uma compra no cartão de crédito.
 * Compras feitas no dia de fechamento ou após (>= closingDay) caem na fatura do próximo mês.
 */
export function getCardInvoiceMonth(dateISO: string, closingDay: number): string {
  const baseMonth = dateISO.slice(0, 7);
  const day = Number.parseInt(dateISO.slice(8, 10), 10);

  if (!Number.isFinite(day)) {
    return baseMonth;
  }

  return day >= closingDay ? shiftMonth(baseMonth, 1) : baseMonth;
}

/**
 * Divide um valor total em centavos em `count` parcelas exatas,
 * somando qualquer resto de arredondamento na primeira parcela.
 */
export function splitInstallments(totalCents: number, count: number): number[] {
  const safeCount = Math.max(1, Math.floor(count));
  const safeTotal = Math.round(totalCents);
  const base = Math.floor(safeTotal / safeCount);
  const remainder = safeTotal - base * safeCount;

  return Array.from({ length: safeCount }, (_, index) =>
    index === 0 ? base + remainder : base
  );
}

function addMonthsClamped(dateISO: string, monthsToAdd: number): string {
  if (monthsToAdd === 0) return dateISO;

  const targetMonth = shiftMonth(dateISO.slice(0, 7), monthsToAdd);
  const [yearStr, monthStr] = targetMonth.split('-');
  const year = Number.parseInt(yearStr, 10);
  const monthNum = Number.parseInt(monthStr, 10);
  const originalDay = Number.parseInt(dateISO.slice(8, 10), 10) || 1;

  const lastDayOfTargetMonth = new Date(year, monthNum, 0).getDate();
  const clampedDay = Math.min(originalDay, lastDayOfTargetMonth);

  return `${targetMonth}-${String(clampedDay).padStart(2, '0')}`;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface CreateTransactionInput {
  type: TransactionType;
  description: string;
  amountCents: number;
  dateISO: string;
  categoryId: string;
  accountId?: string;
  creditCardId?: string;
  paymentMethod: PaymentMethod;
  paid?: boolean;
  installments?: number;
  competenceMonthOverride?: string;
  splits?: Array<{ id?: string; personName: string; amountCents: number; paid?: boolean }>;
  notes?: string;
}

/**
 * Gera 1 ou N lançamentos (parcelas) a partir dos dados de entrada,
 * calculando `competenceMonth` de fatura para cartão de crédito e `installmentGroupId`.
 */
export function createTransactionsFromInput(
  input: CreateTransactionInput,
  creditCards: CreditCard[] = []
): Transaction[] {
  const totalInstallments = Math.max(1, Math.floor(input.installments ?? 1));
  const nowISO = new Date().toISOString();

  const card =
    input.paymentMethod === 'credit' && input.creditCardId
      ? creditCards.find((c) => c.id === input.creditCardId)
      : undefined;

  const firstCompetenceMonth =
    input.competenceMonthOverride ||
    (card
      ? getCardInvoiceMonth(input.dateISO, card.closingDay)
      : input.dateISO.slice(0, 7));

  const cleanedSplits = (input.splits ?? [])
    .map((s) => ({
      personName: s.personName.trim(),
      amountCents: Math.round(s.amountCents),
      paid: Boolean(s.paid),
    }))
    .filter((s) => s.personName.length > 0 && s.amountCents > 0);

  if (totalInstallments === 1) {
    return [
      {
        id: generateId(),
        type: input.type,
        description: input.description.trim(),
        amountCents: Math.round(input.amountCents),
        dateISO: input.dateISO,
        competenceMonth: firstCompetenceMonth,
        categoryId: input.categoryId,
        accountId: input.accountId,
        creditCardId: input.creditCardId,
        paymentMethod: input.paymentMethod,
        paid: input.paid ?? input.paymentMethod !== 'credit',
        splits:
          cleanedSplits.length > 0
            ? cleanedSplits.map((s) => ({
                id: generateId(),
                personName: s.personName,
                amountCents: s.amountCents,
                paid: s.paid,
              }))
            : undefined,
        notes: input.notes?.trim() || undefined,
        createdAt: nowISO,
      },
    ];
  }

  const installmentAmounts = splitInstallments(input.amountCents, totalInstallments);
  const installmentGroupId = generateId();
  const splitInstallmentsMap = cleanedSplits.map((s) => ({
    ...s,
    perInstallment: splitInstallments(s.amountCents, totalInstallments),
  }));

  return installmentAmounts.map((amountCents, index) => ({
    id: generateId(),
    type: input.type,
    description: input.description.trim(),
    amountCents,
    dateISO: addMonthsClamped(input.dateISO, index),
    competenceMonth: shiftMonth(firstCompetenceMonth, index),
    categoryId: input.categoryId,
    accountId: input.accountId,
    creditCardId: input.creditCardId,
    paymentMethod: input.paymentMethod,
    paid: index === 0 ? (input.paid ?? input.paymentMethod !== 'credit') : false,
    installmentGroupId,
    installmentNumber: index + 1,
    totalInstallments,
    splits:
      splitInstallmentsMap.length > 0
        ? splitInstallmentsMap.map((s) => ({
            id: generateId(),
            personName: s.personName,
            amountCents: s.perInstallment[index],
            paid: index === 0 ? s.paid : false,
          }))
        : undefined,
    notes: input.notes?.trim() || undefined,
    createdAt: nowISO,
  }));
}

export interface CategorySummaryItem {
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  color: string;
  icon: string;
  totalCents: number;
  budgetLimitCents: number | null;
  percentageOfExpenses: number;
  percentageOfBudget: number | null;
}

export interface CardInvoiceSummaryItem {
  cardId: string;
  cardName: string;
  brand: CreditCard['brand'];
  color: string;
  closingDay: number;
  dueDay: number;
  limitCents: number;
  invoiceCents: number;
  availableLimitCents: number;
  usagePercentage: number;
}

export interface MonthSummary {
  month: string;
  totalBalanceCents: number;
  incomeCents: number;
  expenseCents: number;
  monthBalanceCents: number;
  byCategory: CategorySummaryItem[];
  cardInvoices: CardInvoiceSummaryItem[];
}

/**
 * Calcula o resumo financeiro consolidado de um mês de competência.
 */
export function computeMonthSummary(state: FinanceState, month: string): MonthSummary {
  const totalBalanceCents = state.accounts.reduce(
    (sum, account) => sum + account.balanceCents,
    0
  );

  const monthTransactions = state.transactions.filter(
    (tx) => tx.competenceMonth === month
  );

  let incomeCents = 0;
  let expenseCents = 0;
  const expenseByCategoryMap = new Map<string, number>();
  const invoiceByCardMap = new Map<string, number>();

  for (const tx of monthTransactions) {
    if (tx.type === 'income') {
      incomeCents += tx.amountCents;
    } else if (tx.type === 'expense') {
      expenseCents += tx.amountCents;
      expenseByCategoryMap.set(
        tx.categoryId,
        (expenseByCategoryMap.get(tx.categoryId) ?? 0) + tx.amountCents
      );

      if (tx.creditCardId) {
        invoiceByCardMap.set(
          tx.creditCardId,
          (invoiceByCardMap.get(tx.creditCardId) ?? 0) + tx.amountCents
        );
      }
    }
  }

  const budgetByCategoryMap = new Map<string, number>();
  for (const budget of state.budgets) {
    if (budget.month === month) {
      budgetByCategoryMap.set(budget.categoryId, budget.limitCents);
    }
  }

  const byCategory: CategorySummaryItem[] = state.categories
    .filter((cat) => cat.type === 'expense')
    .map((cat) => {
      const totalCents = expenseByCategoryMap.get(cat.id) ?? 0;
      const budgetLimitCents = budgetByCategoryMap.get(cat.id) ?? null;
      const percentageOfExpenses =
        expenseCents > 0 ? Math.round((totalCents / expenseCents) * 1000) / 10 : 0;
      const percentageOfBudget =
        budgetLimitCents && budgetLimitCents > 0
          ? Math.round((totalCents / budgetLimitCents) * 1000) / 10
          : null;

      return {
        categoryId: cat.id,
        categoryName: cat.name,
        categorySlug: cat.slug,
        color: cat.color,
        icon: cat.icon,
        totalCents,
        budgetLimitCents,
        percentageOfExpenses,
        percentageOfBudget,
      };
    })
    .filter((item) => item.totalCents > 0 || item.budgetLimitCents !== null)
    .sort((a, b) => b.totalCents - a.totalCents);

  const cardInvoices: CardInvoiceSummaryItem[] = state.creditCards.map((card) => {
    const invoiceCents = invoiceByCardMap.get(card.id) ?? 0;
    const availableLimitCents = Math.max(0, card.limitCents - invoiceCents);
    const usagePercentage =
      card.limitCents > 0
        ? Math.round((invoiceCents / card.limitCents) * 1000) / 10
        : 0;

    return {
      cardId: card.id,
      cardName: card.name,
      brand: card.brand,
      color: card.color,
      closingDay: card.closingDay,
      dueDay: card.dueDay,
      limitCents: card.limitCents,
      invoiceCents,
      availableLimitCents,
      usagePercentage,
    };
  });

  return {
    month,
    totalBalanceCents,
    incomeCents,
    expenseCents,
    monthBalanceCents: incomeCents - expenseCents,
    byCategory,
    cardInvoices,
  };
}
