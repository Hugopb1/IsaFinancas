import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runParseTransactionAgent } from '@/lib/ai/router';
import { UserKeysSchema } from '@/lib/ai/schemas';

const ParseTransactionRequestSchema = z.object({
  text: z.string().trim().min(2, 'Informe uma descrição para o lançamento').max(500),
  userKeys: UserKeysSchema,
  referenceDateISO: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'referenceDateISO deve estar no formato YYYY-MM-DD')
    .optional(),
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

  const parsed = ParseTransactionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Dados de entrada inválidos.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { text, userKeys, referenceDateISO } = parsed.data;
  const result = await runParseTransactionAgent(text, userKeys, referenceDateISO);

  return NextResponse.json(result, { status: 200 });
}
