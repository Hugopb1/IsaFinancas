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
  local: 'AnÃ¡lise Local',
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
        throw new Error(errBody.error ?? 'Erro ao gerar anÃ¡lise financeira.');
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
      ? 'text-[#60a5fa] bg-[#2f6bff]/15 border-[#2f6bff]/40'
      : (analysis?.healthScore ?? 0) >= 50
        ? 'text-amber-300 bg-amber-500/15 border-amber-500/40'
        : 'text-[#f06573] bg-[#e05260]/15 border-[#e05260]/40';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-[#2a2c29] bg-[#1a1b19] p-5 text-[#f3f4f2] shadow-2xl sm:rounded-2xl sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2a2c29] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2f6bff] text-[#111210]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#f3f4f2]">
                Consultor Financeiro IA
              </h2>
              <p className="text-xs text-[#737a72]">
                DiagnÃ³stico de {formatMonthLabel(selectedMonth)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {result?.providerUsed && (
              <span className="rounded-full bg-[#2f6bff]/15 px-2.5 py-1 text-[11px] font-semibold text-[#60a5fa]">
                {PROVIDER_LABELS[result.providerUsed]}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="rounded-xl p-1.5 text-[#737a72] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="mt-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#60a5fa]" />
              <p className="mt-3 text-sm font-semibold text-[#f3f4f2]">
                Analisando suas receitas, despesas e faturas...
              </p>
              <p className="mt-1 text-xs text-[#737a72]">
                Usando fallback inteligente entre provedores gratuitos.
              </p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-[#e05260]/30 bg-[#e05260]/10 p-5 text-center">
              <p className="text-sm font-semibold text-[#f06573]">{error}</p>
              <button
                type="button"
                onClick={runAnalysis}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#e05260] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c9414f]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Tentar novamente</span>
              </button>
            </div>
          ) : analysis ? (
            <div className="space-y-5">
              {/* Score & Headline */}
              <div className="flex flex-col gap-4 rounded-2xl border border-[#2a2c29] bg-[#222421] p-4 sm:flex-row sm:items-center">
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
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#737a72]">
                    Resumo executivo
                  </p>
                  <p className="mt-1 text-sm font-semibold leading-relaxed text-[#f3f4f2]">
                    {analysis.headline}
                  </p>
                </div>
              </div>

              {/* Destaques */}
              {analysis.highlights.length > 0 && (
                <div className="rounded-2xl border border-[#2f6bff]/30 bg-[#2f6bff]/10 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#60a5fa]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Pontos positivos</span>
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[#f3f4f2]">
                    {analysis.highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#60a5fa]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Alertas */}
              {analysis.warnings.length > 0 && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Pontos de atenÃ§Ã£o</span>
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[#f3f4f2]">
                    {analysis.warnings.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* RecomendaÃ§Ãµes */}
              {analysis.recommendations.length > 0 && (
                <div className="rounded-2xl border border-[#2a2c29] bg-[#222421] p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#60a5fa]">
                    <Lightbulb className="h-4 w-4" />
                    <span>RecomendaÃ§Ãµes prÃ¡ticas</span>
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[#f3f4f2]">
                    {analysis.recommendations.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2f6bff]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#2a2c29] pt-4">
                <button
                  type="button"
                  onClick={runAnalysis}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a2c29] bg-[#222421] px-3.5 py-2 text-xs font-semibold text-[#9ca39b] transition-colors hover:text-[#f3f4f2]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Atualizar anÃ¡lise</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#2f6bff] px-5 py-2 text-xs font-bold text-[#111210] transition-colors hover:bg-[#2457d6]"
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
