import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';
import type { z } from 'zod';
import type {
  AIProviderId,
  AIRouteResponse,
  AIUserKeys,
  FinancialAnalysisData,
  ParsedTransactionData,
} from '@/types/finance';
import type { MonthSummary } from '@/lib/finance-utils';
import {
  FinancialAnalysisSchema,
  TransactionParseSchema,
} from '@/lib/ai/schemas';
import {
  analyzeFinancesLocal,
  parseTransactionLocal,
} from '@/lib/ai/local-fallback';

const AI_TIMEOUT_MS = 7000;

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(withoutFences);
  } catch {
    const start = withoutFences.indexOf('{');
    const end = withoutFences.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(withoutFences.slice(start, end + 1));
    }
    throw new Error('Resposta não contém JSON válido');
  }
}

async function callGeminiJSON(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<unknown> {
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: userPrompt,
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: 'application/json',
      temperature: 0.1,
      abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
    },
  });

  const text = response.text ?? '';
  if (!text.trim()) {
    throw new Error('Gemini retornou resposta vazia');
  }

  return extractJsonObject(text);
}

async function callOpenAICompatibleJSON(
  apiKey: string,
  baseURL: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  defaultHeaders?: Record<string, string>
): Promise<unknown> {
  const client = new OpenAI({
    apiKey,
    baseURL,
    defaultHeaders,
  });

  const completion = await client.chat.completions.create(
    {
      model,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    },
    {
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    }
  );

  const content = completion.choices[0]?.message?.content ?? '';
  if (!content.trim()) {
    throw new Error(`Provedor (${model}) retornou resposta vazia`);
  }

  return extractJsonObject(content);
}

interface ProviderSpec {
  id: Exclude<AIProviderId, 'local'>;
  getKey: (userKeys?: AIUserKeys) => string | undefined;
  invoke: (
    apiKey: string,
    systemPrompt: string,
    userPrompt: string
  ) => Promise<unknown>;
}

const PROVIDERS: ProviderSpec[] = [
  {
    id: 'gemini',
    getKey: (userKeys) =>
      userKeys?.geminiKey?.trim() || process.env.GEMINI_API_KEY?.trim(),
    invoke: callGeminiJSON,
  },
  {
    id: 'groq',
    getKey: (userKeys) =>
      userKeys?.groqKey?.trim() || process.env.GROQ_API_KEY?.trim(),
    invoke: (apiKey, systemPrompt, userPrompt) =>
      callOpenAICompatibleJSON(
        apiKey,
        'https://api.groq.com/openai/v1',
        'llama-3.3-70b-versatile',
        systemPrompt,
        userPrompt
      ),
  },
  {
    id: 'openrouter',
    getKey: (userKeys) =>
      userKeys?.openrouterKey?.trim() || process.env.OPENROUTER_API_KEY?.trim(),
    invoke: (apiKey, systemPrompt, userPrompt) =>
      callOpenAICompatibleJSON(
        apiKey,
        'https://openrouter.ai/api/v1',
        'openrouter/free',
        systemPrompt,
        userPrompt,
        {
          'HTTP-Referer': 'https://isabelle-financas.local',
          'X-Title': 'Isabelle Financas PWA',
        }
      ),
  },
];

async function runCascade<T>(
  schema: z.ZodType<T>,
  systemPrompt: string,
  userPrompt: string,
  localFallback: () => T,
  userKeys?: AIUserKeys
): Promise<AIRouteResponse<T>> {
  const attempts: AIRouteResponse<T>['attempts'] = [];

  for (const provider of PROVIDERS) {
    const apiKey = provider.getKey(userKeys);
    if (!apiKey) {
      attempts.push({
        provider: provider.id,
        ok: false,
        reason: 'Chave não configurada',
      });
      continue;
    }

    try {
      const rawJson = await provider.invoke(apiKey, systemPrompt, userPrompt);
      const parsed = schema.safeParse(rawJson);

      if (!parsed.success) {
        attempts.push({
          provider: provider.id,
          ok: false,
          reason: 'JSON fora do schema esperado',
        });
        continue;
      }

      attempts.push({ provider: provider.id, ok: true });
      return {
        data: parsed.data,
        providerUsed: provider.id,
        fallbackUsed: attempts.length > 1,
        attempts,
      };
    } catch (error) {
      const reason =
        error instanceof Error ? error.message : 'Erro desconhecido';
      attempts.push({
        provider: provider.id,
        ok: false,
        reason,
      });
    }
  }

  const localData = localFallback();
  attempts.push({ provider: 'local', ok: true });

  return {
    data: localData,
    providerUsed: 'local',
    fallbackUsed: true,
    attempts,
  };
}

/**
 * Agente 1: Interpreta texto livre em PT-BR e retorna um lançamento financeiro estruturado.
 */
export async function runParseTransactionAgent(
  text: string,
  userKeys?: AIUserKeys,
  referenceDateISO = new Date().toISOString().slice(0, 10)
): Promise<AIRouteResponse<ParsedTransactionData>> {
  const systemPrompt = [
    'Você é um assistente financeiro brasileiro especialista em extrair lançamentos de texto livre.',
    'Responda EXCLUSIVAMENTE com um JSON válido contendo exatamente as chaves:',
    '{',
    '  "type": "income" | "expense",',
    '  "description": string (curta e clara em PT-BR, máx 160 chars),',
    '  "amountCents": number (inteiro em centavos, ex: R$ 89,90 -> 8990),',
    '  "categorySlug": "salario" | "freelance" | "rendimentos" | "alimentacao" | "moradia" | "transporte" | "lazer" | "saude" | "assinaturas" | "outros",',
    '  "paymentMethod": "pix" | "debit" | "credit" | "cash" | "transfer",',
    '  "installments": number (inteiro >= 1, padrão 1),',
    '  "dateISO": "YYYY-MM-DD",',
    '  "confidence": number (0 a 1)',
    '}',
    `Data de referência para "hoje": ${referenceDateISO}.`,
  ].join('\n');

  const userPrompt = `Extraia o lançamento do seguinte texto: "${text}"`;

  return runCascade(
    TransactionParseSchema,
    systemPrompt,
    userPrompt,
    () => parseTransactionLocal(text, referenceDateISO),
    userKeys
  );
}

/**
 * Agente 2: Analisa o resumo financeiro mensal e retorna score, destaques, alertas e recomendações.
 */
export async function runFinancialAnalysisAgent(
  summaryPayload: MonthSummary,
  userKeys?: AIUserKeys
): Promise<AIRouteResponse<FinancialAnalysisData>> {
  const systemPrompt = [
    'Você é um consultor financeiro pessoal brasileiro objetivo e empático.',
    'Analise o resumo financeiro (valores em centavos, 100 centavos = R$ 1,00) e responda EXCLUSIVAMENTE com um JSON válido:',
    '{',
    '  "headline": string (resumo executivo em 1 frase em PT-BR),',
    '  "healthScore": number (inteiro de 0 a 100),',
    '  "highlights": string[] (até 4 pontos positivos ou fatos relevantes em PT-BR),',
    '  "warnings": string[] (até 4 alertas de orçamento, déficit ou cartão em PT-BR),',
    '  "recommendations": string[] (até 4 ações práticas em PT-BR)',
    '}',
  ].join('\n');

  const userPrompt = `Resumo financeiro do mês:\n${JSON.stringify(summaryPayload)}`;

  return runCascade(
    FinancialAnalysisSchema,
    systemPrompt,
    userPrompt,
    () => analyzeFinancesLocal(summaryPayload),
    userKeys
  );
}
