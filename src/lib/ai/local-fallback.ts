import type {
  FinancialAnalysisData,
  ParsedTransactionData,
  PaymentMethod,
} from '@/types/finance';
import {
  formatBRL,
  formatMonthLabel,
  parseBRLInputToCents,
  type MonthSummary,
} from '@/lib/finance-utils';

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function addDaysISO(dateISO: string, deltaDays: number): string {
  const [y, m, d] = dateISO.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function extractDateISO(text: string, referenceDateISO: string): string {
  const norm = normalizeText(text);

  if (/\banteontem\b/.test(norm)) {
    return addDaysISO(referenceDateISO, -2);
  }
  if (/\bontem\b/.test(norm)) {
    return addDaysISO(referenceDateISO, -1);
  }
  if (/\bhoje\b/.test(norm)) {
    return referenceDateISO;
  }

  const dateMatch = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (dateMatch) {
    const day = Number.parseInt(dateMatch[1], 10);
    const month = Number.parseInt(dateMatch[2], 10);
    const refYear = Number.parseInt(referenceDateISO.slice(0, 4), 10);
    let year = refYear;

    if (dateMatch[3]) {
      const parsedYear = Number.parseInt(dateMatch[3], 10);
      year = parsedYear < 100 ? 2000 + parsedYear : parsedYear;
    }

    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  return referenceDateISO;
}

function extractInstallments(text: string): number {
  const match = text.match(/\b(\d{1,2})\s*(?:x|vezes|parcelas?)\b/i);
  if (!match) return 1;
  const count = Number.parseInt(match[1], 10);
  if (!Number.isFinite(count) || count < 1) return 1;
  return Math.min(count, 60);
}

function extractAmountCents(text: string): number {
  // Remove datas e parcelas para não confundir com o valor monetário
  const sanitized = text
    .replace(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g, ' ')
    .replace(/\b\d{1,2}\s*(?:x|vezes|parcelas?)\b/gi, ' ');

  const currencyMatch = sanitized.match(/r\$\s*([\d.,]+)/i);
  if (currencyMatch) {
    return parseBRLInputToCents(currencyMatch[1]);
  }

  const reaisMatch = sanitized.match(/([\d.,]+)\s*(?:reais|real|conto|contos)\b/i);
  if (reaisMatch) {
    return parseBRLInputToCents(reaisMatch[1]);
  }

  const numberMatch = sanitized.match(/\b(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})|\d+(?:[.,]\d{1,2})?)\b/);
  if (numberMatch) {
    return parseBRLInputToCents(numberMatch[1]);
  }

  return 0;
}

function extractPaymentMethod(text: string, installments: number): PaymentMethod {
  const norm = normalizeText(text);

  if (/\bpix\b/.test(norm)) return 'pix';
  if (/\b(debito|no debito)\b/.test(norm)) return 'debit';
  if (/\b(dinheiro|especie)\b/.test(norm)) return 'cash';
  if (/\b(ted|doc|transferencia)\b/.test(norm)) return 'transfer';
  if (/\b(credito|cartao|nubank|itau|parcelado|fatura)\b/.test(norm)) return 'credit';

  return installments > 1 ? 'credit' : 'pix';
}

const INCOME_KEYWORDS = [
  'salario',
  'recebi',
  'ganhei',
  'freela',
  'freelance',
  'rendimento',
  'dividendo',
  'juros',
  'reembolso',
  'pix recebido',
  'pagamento recebido',
  'venda',
  'bonus',
];

const CATEGORY_RULES: Array<{
  slug: string;
  type: 'income' | 'expense';
  keywords: string[];
}> = [
  {
    slug: 'salario',
    type: 'income',
    keywords: ['salario', 'holerite', 'pagamento mensal', 'adiantamento'],
  },
  {
    slug: 'freelance',
    type: 'income',
    keywords: ['freela', 'freelance', 'projeto', 'consultoria', 'cliente'],
  },
  {
    slug: 'rendimentos',
    type: 'income',
    keywords: ['rendimento', 'cdb', 'tesouro', 'dividendo', 'caixinha', 'juros'],
  },
  {
    slug: 'alimentacao',
    type: 'expense',
    keywords: [
      'mercado',
      'supermercado',
      'ifood',
      'almoco',
      'jantar',
      'cafe',
      'padaria',
      'restaurante',
      'lanche',
      'pizza',
      'hamburguer',
      'comida',
      'acougue',
      'feira',
    ],
  },
  {
    slug: 'moradia',
    type: 'expense',
    keywords: [
      'aluguel',
      'condominio',
      'luz',
      'energia',
      'agua',
      'internet',
      'gas',
      'iptu',
      'casa',
      'apartamento',
    ],
  },
  {
    slug: 'transporte',
    type: 'expense',
    keywords: [
      'uber',
      '99',
      'taxi',
      'onibus',
      'metro',
      'gasolina',
      'combustivel',
      'etanol',
      'estacionamento',
      'pedagio',
      'passagem',
    ],
  },
  {
    slug: 'saude',
    type: 'expense',
    keywords: [
      'farmacia',
      'remedio',
      'medico',
      'consulta',
      'dentista',
      'exame',
      'academia',
      'smart fit',
      'plano de saude',
      'terapia',
    ],
  },
  {
    slug: 'assinaturas',
    type: 'expense',
    keywords: [
      'netflix',
      'spotify',
      'icloud',
      'youtube',
      'prime',
      'disney',
      'chatgpt',
      'assinatura',
      'mensalidade',
      'streaming',
    ],
  },
  {
    slug: 'lazer',
    type: 'expense',
    keywords: [
      'cinema',
      'show',
      'ingresso',
      'bar',
      'viagem',
      'hotel',
      'jogo',
      'steam',
      'lazer',
      'passeio',
      'festa',
    ],
  },
];

function classifyTypeAndCategory(text: string): {
  type: 'income' | 'expense';
  categorySlug: string;
  matchedCategory: boolean;
} {
  const norm = normalizeText(text);
  const isIncome = INCOME_KEYWORDS.some((kw) => norm.includes(kw));

  for (const rule of CATEGORY_RULES) {
    if (isIncome && rule.type !== 'income') continue;
    if (!isIncome && rule.type === 'income') continue;

    if (rule.keywords.some((kw) => norm.includes(kw))) {
      return {
        type: rule.type,
        categorySlug: rule.slug,
        matchedCategory: true,
      };
    }
  }

  return {
    type: isIncome ? 'income' : 'expense',
    categorySlug: isIncome ? 'freelance' : 'outros',
    matchedCategory: false,
  };
}

function buildDescription(text: string): string {
  const cleaned = text
    .replace(/r\$\s*[\d.,]+/gi, '')
    .replace(/\b\d{1,2}\s*(?:x|vezes|parcelas?)\b/gi, '')
    .replace(/\b(hoje|ontem|anteontem)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const candidate = cleaned.length >= 3 ? cleaned : text.trim();
  if (!candidate) return 'Lançamento financeiro';

  return candidate.charAt(0).toUpperCase() + candidate.slice(1, 120);
}

/**
 * Parser determinístico offline em PT-BR para transformar texto livre em lançamento estruturado.
 */
export function parseTransactionLocal(
  text: string,
  referenceDateISO = new Date().toISOString().slice(0, 10)
): ParsedTransactionData {
  const installments = extractInstallments(text);
  const amountCents = extractAmountCents(text);
  const dateISO = extractDateISO(text, referenceDateISO);
  const paymentMethod = extractPaymentMethod(text, installments);
  const { type, categorySlug, matchedCategory } = classifyTypeAndCategory(text);
  const description = buildDescription(text);

  let confidence = 0.55;
  if (amountCents > 0) confidence += 0.2;
  if (matchedCategory) confidence += 0.15;

  return {
    type,
    description,
    amountCents,
    categorySlug,
    paymentMethod,
    installments,
    dateISO,
    confidence: Math.min(0.95, Number(confidence.toFixed(2))),
  };
}

/**
 * Analista financeiro local offline que gera score, destaques, alertas e recomendações em PT-BR.
 */
export function analyzeFinancesLocal(summary: MonthSummary): FinancialAnalysisData {
  const {
    month,
    totalBalanceCents,
    incomeCents,
    expenseCents,
    monthBalanceCents,
    byCategory,
    cardInvoices,
  } = summary;

  const monthLabel = formatMonthLabel(month);
  const savingsRate =
    incomeCents > 0 ? (monthBalanceCents / incomeCents) * 100 : expenseCents > 0 ? -100 : 0;

  let score = 70;
  if (savingsRate >= 25) score += 20;
  else if (savingsRate >= 10) score += 10;
  else if (savingsRate < 0) score -= 20;

  const exceededBudgets = byCategory.filter(
    (c) => c.percentageOfBudget !== null && c.percentageOfBudget > 100
  );
  const nearLimitBudgets = byCategory.filter(
    (c) =>
      c.percentageOfBudget !== null &&
      c.percentageOfBudget >= 85 &&
      c.percentageOfBudget <= 100
  );

  score -= exceededBudgets.length * 8;

  const highUsageCards = cardInvoices.filter((c) => c.usagePercentage >= 80);
  score -= highUsageCards.length * 8;

  const healthScore = Math.max(0, Math.min(100, Math.round(score)));

  const highlights: string[] = [];
  const warnings: string[] = [];
  const recommendations: string[] = [];

  highlights.push(
    `Saldo consolidado em contas de ${formatBRL(totalBalanceCents)}.`
  );

  if (monthBalanceCents >= 0) {
    highlights.push(
      `Superávit de ${formatBRL(monthBalanceCents)} em ${monthLabel} (${savingsRate.toFixed(1)}% da receita).`
    );
  } else {
    warnings.push(
      `Déficit mensal de ${formatBRL(Math.abs(monthBalanceCents))} em ${monthLabel}: despesas superaram receitas.`
    );
  }

  for (const cat of exceededBudgets) {
    warnings.push(
      `Orçamento de ${cat.categoryName} excedido (${cat.percentageOfBudget}% da meta de ${formatBRL(cat.budgetLimitCents ?? 0)}).`
    );
  }

  for (const cat of nearLimitBudgets) {
    warnings.push(
      `Categoria ${cat.categoryName} próxima do limite (${cat.percentageOfBudget}% utilizado).`
    );
  }

  for (const card of highUsageCards) {
    warnings.push(
      `Cartão ${card.cardName} com ${card.usagePercentage}% do limite comprometido na fatura.`
    );
  }

  if (byCategory.length > 0) {
    const top = byCategory[0];
    highlights.push(
      `Maior concentração de gastos em ${top.categoryName}: ${formatBRL(top.totalCents)} (${top.percentageOfExpenses}% das despesas).`
    );

    if (top.percentageOfExpenses > 35) {
      recommendations.push(
        `Avalie reduzir ou parcelar melhor gastos de ${top.categoryName}, que representam ${top.percentageOfExpenses}% do mês.`
      );
    }
  }

  if (savingsRate < 15 && incomeCents > 0) {
    recommendations.push(
      'Tente reservar ao menos 15% a 20% da receita mensal logo após receber o salário para fortalecer sua reserva.'
    );
  } else if (monthBalanceCents > 0) {
    recommendations.push(
      `Direcione parte do saldo positivo (${formatBRL(monthBalanceCents)}) para investimentos de liquidez diária.`
    );
  }

  if (cardInvoices.some((c) => c.invoiceCents > 0)) {
    recommendations.push(
      'Acompanhe o dia de fechamento dos cartões para jogar compras não urgentes para a fatura seguinte.'
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      'Mantenha o registro diário de pequenos gastos para preservar a previsibilidade do orçamento.'
    );
  }

  const headline =
    healthScore >= 80
      ? `Saúde financeira sólida em ${monthLabel}, com bom controle de orçamento.`
      : healthScore >= 55
        ? `Saúde financeira equilibrada em ${monthLabel}, com pontos de atenção.`
        : `Atenção redobrada em ${monthLabel}: ajuste despesas e limites de cartão.`;

  return {
    headline,
    healthScore,
    highlights: highlights.slice(0, 4),
    warnings: warnings.slice(0, 4),
    recommendations: recommendations.slice(0, 4),
  };
}
