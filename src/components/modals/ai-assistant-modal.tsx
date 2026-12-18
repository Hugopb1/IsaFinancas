'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AIProviderId,
  AIRouteResponse,
  AIUserKeys,
  FinancialAnalysisData,
} from '@/types/finance';
import { formatMonthLabel, type MonthSummary } from '@/lib/finance-utils';

interface AiAssistantModalProps {
  open: boolean;
  onClose: () => void;
  selectedMonth: string;
  monthSummary: MonthSummary;
  aiKeys: AIUserKeys;
}

const PROVIDER_LABELS: Record<AIProviderId, string> = {
  gemini: 'Gemini',
  groq: 'Groq',
  openrouter: 'OpenRouter',
  local: 'Análise Local',
};

export function AiAssistantModal({
  open,
  onClose,
  selectedMonth,
  monthSummary,
  aiKeys,
}: AiAssistantModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] =
    useState<AIRouteResponse<FinancialAnalysisData> | null>(null);

  const runAnalysis = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: monthSummary,
          userKeys: aiKeys,
        }),
      });

      if (!response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errBody.error ?? 'Erro ao gerar análise financeira.');
      }

      const data =
        (await response.json()) as AIRouteResponse<FinancialAnalysisData>;
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Falha ao consultar o Consultor IA.'
      );
    } finally {
      setLoading(false);
    }
  }, [monthSummary, aiKeys]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      void runAnalysis();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, runAnalysis]);

  if (!open) return null;

  const analysis = result?.data;
  const scoreColor =
    (analysis?.healthScore ?? 0) >= 75
      ? 'text-emerald-600 bg-emerald-50 border-emerald-200'
      : (analysis?.healthScore ?? 0) >= 50
        ? 'text-amber-600 bg-amber-50 border-amber-200'
        : 'text-rose-600 bg-rose-50 border-rose-200';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#132348]/40 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-[#e2e9f4] bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e2e9f4] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1b52df] text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#132348]">
                Consultor Financeiro IA
              </h2>
              <p className="text-xs text-[#637593]">
                Diagnóstico de {formatMonthLabel(selectedMonth)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {result?.providerUsed && (
              <span className="rounded-full bg-[#eaf0ff] px-2.5 py-1 text-[11px] font-semibold text-[#1b52df]">
                {PROVIDER_LABELS[result.providerUsed]}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="rounded-xl p-1.5 text-[#637593] hover:bg-[#f4f7fc] hover:text-[#132348]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="mt-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#1b52df]" />
              <p className="mt-3 text-sm font-semibold text-[#132348]">
                Analisando suas receitas, despesas e faturas...
              </p>
              <p className="mt-1 text-xs text-[#637593]">
                Usando fallback inteligente entre provedores gratuitos.
              </p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center">
              <p className="text-sm font-semibold text-rose-700">{error}</p>
              <button
                type="button"
                onClick={runAnalysis}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Tentar novamente</span>
              </button>
            </div>
          ) : analysis ? (
            <div className="space-y-5">
              {/* Score & Headline */}
              <div className="flex flex-col gap-4 rounded-2xl border border-[#e2e9f4] bg-[#f4f7fc]/60 p-4 sm:flex-row sm:items-center">
                <div
                  className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border ${scoreColor}`}
                >
                  <span className="text-2xl font-bold leading-none">
                    {analysis.healthScore}
                  </span>
                  <span className="mt-1 text-[10px] font-semibold uppercase">
                    Score
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#637593]">
                    Resumo executivo
                  </p>
                  <p className="mt-1 text-sm font-semibold leading-relaxed text-[#132348]">
                    {analysis.headline}
                  </p>
                </div>
              </div>

              {/* Destaques */}
              {analysis.highlights.length > 0 && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Pontos positivos</span>
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[#132348]">
                    {analysis.highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Alertas */}
              {analysis.warnings.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Pontos de atenção</span>
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[#132348]">
                    {analysis.warnings.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Recomendações */}
              {analysis.recommendations.length > 0 && (
                <div className="rounded-2xl border border-[#1b52df]/20 bg-[#eaf0ff]/50 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1b52df]">
                    <Lightbulb className="h-4 w-4" />
                    <span>Recomendações práticas</span>
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[#132348]">
                    {analysis.recommendations.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1b52df]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#e2e9f4] pt-4">
                <button
                  type="button"
                  onClick={runAnalysis}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2e9f4] px-3.5 py-2 text-xs font-semibold text-[#52627f] hover:bg-[#f4f7fc]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Atualizar análise</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#1b52df] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1644bd]"
                >
                  Entendi
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
