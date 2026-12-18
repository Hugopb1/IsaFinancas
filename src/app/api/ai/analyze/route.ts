import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runFinancialAnalysisAgent } from '@/lib/ai/router';
import { UserKeysSchema } from '@/lib/ai/schemas';
import type { MonthSummary } from '@/lib/finance-utils';

const CategorySummaryItemSchema = z.object({
  categoryId: z.string(),
  categoryName: z.string(),
  categorySlug: z.string(),
  color: z.string(),
  icon: z.string(),
  totalCents: z.number().nonnegative(),
  budgetLimitCents: z.number().nullable(),
  percentageOfExpenses: z.number(),
  percentageOfBudget: z.number().nullable(),
});

const CardInvoiceSummaryItemSchema = z.object({
  cardId: z.string(),
  cardName: z.string(),
  brand: z.enum(['mastercard', 'visa', 'elo', 'other']),
  color: z.string(),
  closingDay: z.number().int().min(1).max(31),
  dueDay: z.number().int().min(1).max(31),
  limitCents: z.number().nonnegative(),
  invoiceCents: z.number().nonnegative(),
  availableLimitCents: z.number().nonnegative(),
  usagePercentage: z.number(),
});

const MonthSummarySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  totalBalanceCents: z.number(),
  incomeCents: z.number().nonnegative(),
  expenseCents: z.number().nonnegative(),
  monthBalanceCents: z.number(),
  byCategory: z.array(CategorySummaryItemSchema),
  cardInvoices: z.array(CardInvoiceSummaryItemSchema),
});

const AnalyzeRequestSchema = z.object({
  summary: MonthSummarySchema,
  userKeys: UserKeysSchema,
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Corpo da requisição JSON inválido.' },
      { status: 400 }
    );
  }

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Resumo financeiro inválido.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { summary, userKeys } = parsed.data;
  const result = await runFinancialAnalysisAgent(
    summary as MonthSummary,
    userKeys
  );

  return NextResponse.json(result, { status: 200 });
}
