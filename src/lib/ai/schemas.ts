import { z } from 'zod';

export const PaymentMethodSchema = z.enum([
  'pix',
  'debit',
  'credit',
  'cash',
  'transfer',
]);

export const TransactionParseSchema = z.object({
  type: z.enum(['income', 'expense']),
  description: z.string().trim().min(1).max(160),
  amountCents: z.number().int().nonnegative(),
  categorySlug: z.string().trim().min(1),
  paymentMethod: PaymentMethodSchema,
  installments: z.number().int().min(1).max(60),
  dateISO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  confidence: z.number().min(0).max(1),
});

export const FinancialAnalysisSchema = z.object({
  headline: z.string().trim().min(1).max(240),
  healthScore: z.number().int().min(0).max(100),
  highlights: z.array(z.string().trim().min(1)).max(6),
  warnings: z.array(z.string().trim().min(1)).max(6),
  recommendations: z.array(z.string().trim().min(1)).max(6),
});

export const UserKeysSchema = z
  .object({
    geminiKey: z.string().trim().optional(),
    groqKey: z.string().trim().optional(),
    openrouterKey: z.string().trim().optional(),
  })
  .optional();
