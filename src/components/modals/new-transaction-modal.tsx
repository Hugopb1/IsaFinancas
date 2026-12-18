'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Sparkles, X } from 'lucide-react';
import type {
  AIProviderId,
  AIRouteResponse,
  AIUserKeys,
  FinanceState,
  ParsedTransactionData,
  PaymentMethod,
} from '@/types/finance';
import {
  parseBRLInputToCents,
  type CreateTransactionInput,
} from '@/lib/finance-utils';
import { getTodayLocalISO } from '@/lib/demo-data';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructorLike = new () => SpeechRecognitionInstanceLike;

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: SpeechRecognitionConstructorLike;
  webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
}

interface NewTransactionModalProps {
  open: boolean;
  onClose: () => void;
  state: FinanceState;
  selectedMonth: string;
  aiKeys: AIUserKeys;
  onSubmit: (input: CreateTransactionInput) => void;
}

const PROVIDER_LABELS: Record<AIProviderId, string> = {
  gemini: 'Gemini',
  groq: 'Groq',
  openrouter: 'OpenRouter',
  local: 'Parser Local',
};

export function NewTransactionModal({
  open,
  onClose,
  state,
  aiKeys,
  onSubmit,
}: NewTransactionModalProps) {
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [providerUsed, setProviderUsed] = useState<AIProviderId | null>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(
    () => state.categories.find((c) => c.type === 'expense')?.id ?? ''
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [accountId, setAccountId] = useState(() => state.accounts[0]?.id ?? '');
  const [creditCardId, setCreditCardId] = useState(
    () => state.creditCards[0]?.id ?? ''
  );
  const [installments, setInstallments] = useState(1);
  const [dateISO, setDateISO] = useState(() => getTodayLocalISO());
  const [paid, setPaid] = useState(true);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignora erro ao encerrar microfone
      }
      recognitionRef.current = null;
    };
  }, []);

  const availableCategories = useMemo(
    () => state.categories.filter((c) => c.type === type),
    [state.categories, type]
  );

  const effectiveCategoryId = availableCategories.some((c) => c.id === categoryId)
    ? categoryId
    : (availableCategories[0]?.id ?? '');

  if (!open) return null;

  const handleParseWithAI = async (overrideText?: string) => {
    const text = (overrideText ?? aiPrompt).trim();
    if (text.length < 2) {
      setAiError('Digite ou fale uma frase como: "Gastei 120 no mercado em 2x no cartão".');
      return;
    }

    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch('/api/ai/parse-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          userKeys: aiKeys,
          referenceDateISO: getTodayLocalISO(),
        }),
      });

      if (!response.ok) {
        const errData = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errData.error ?? 'Não foi possível interpretar o texto.');
      }

      const result =
        (await response.json()) as AIRouteResponse<ParsedTransactionData>;
      const parsed = result.data;

      setProviderUsed(result.providerUsed);
      setType(parsed.type);
      setDescription(parsed.description);
      setAmountStr((parsed.amountCents / 100).toFixed(2).replace('.', ','));
      setPaymentMethod(parsed.paymentMethod);
      setInstallments(Math.max(1, parsed.installments || 1));
      setDateISO(parsed.dateISO);
      setPaid(parsed.paymentMethod !== 'credit');

      const matchedCat = state.categories.find(
        (c) => c.slug === parsed.categorySlug && c.type === parsed.type
      );
      if (matchedCat) {
        setCategoryId(matchedCat.id);
      }

      // Tenta selecionar cartão mencionado no prompt
      if (parsed.paymentMethod === 'credit' && state.creditCards.length > 0) {
        const lower = text.toLowerCase();
        const matchedCard = state.creditCards.find((card) =>
          lower.includes(card.name.toLowerCase().split(' ')[0])
        );
        setCreditCardId(matchedCard?.id ?? state.creditCards[0].id);
      }
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Erro ao consultar o agente de IA.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    setAiError(null);

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignora
      }
      setIsListening(false);
      return;
    }

    if (typeof window === 'undefined') return;
    const w = window as WindowWithSpeechRecognition;
    const SpeechRecognitionCtor = w.SpeechRecognition ?? w.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setAiError(
        'Seu navegador não suporta comando de voz direto. Use o Chrome/Edge ou o microfone do teclado do celular.'
      );
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'pt-BR';
    recognition.continuous = false;
    recognition.interimResults = true;

    let latestTranscript = '';

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      latestTranscript = combined.trim();
      setAiPrompt(latestTranscript);
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setAiError('Permissão do microfone negada. Libere o microfone no navegador e tente novamente.');
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setAiError('Não consegui ouvir o áudio. Tente novamente.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      if (latestTranscript.length >= 2) {
        void handleParseWithAI(latestTranscript);
      }
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setAiError('Não foi possível iniciar o microfone.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountCents = parseBRLInputToCents(amountStr);
    if (!description.trim() || amountCents <= 0 || !effectiveCategoryId) return;

    const isCredit = paymentMethod === 'credit' && type === 'expense';

    onSubmit({
      type,
      description: description.trim(),
      amountCents,
      dateISO,
      categoryId: effectiveCategoryId,
      paymentMethod: type === 'income' && paymentMethod === 'credit' ? 'pix' : paymentMethod,
      accountId: isCredit ? undefined : accountId || undefined,
      creditCardId: isCredit ? creditCardId || undefined : undefined,
      installments: isCredit ? installments : 1,
      paid: isCredit ? false : paid,
    });
    onClose();
  };

  const isCreditMode = paymentMethod === 'credit' && type === 'expense';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#132348]/40 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[#e2e9f4] bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between border-b border-[#e2e9f4] pb-3.5">
          <h2 className="text-lg font-bold text-[#132348]">Novo lançamento</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-xl p-1.5 text-[#637593] hover:bg-[#f4f7fc] hover:text-[#132348]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Caixa Agente IA */}
        <div className="mt-4 rounded-2xl border border-[#1b52df]/25 bg-[#eaf0ff]/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="ai-tx-input"
              className="flex items-center gap-1.5 text-xs font-bold text-[#1b52df]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Preencher com Agente IA</span>
            </label>
            {providerUsed && (
              <span className="rounded-full bg-[#1b52df] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                {PROVIDER_LABELS[providerUsed]}
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="ai-tx-input"
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleParseWithAI();
                }
              }}
              placeholder={
                isListening
                  ? 'Ouvindo... fale seu gasto agora'
                  : 'Ex: "Gastei 120 no mercado em 2x no cartão"'
              }
              className="flex-1 rounded-xl border border-[#e2e9f4] bg-white px-3 py-2 text-sm text-[#132348] placeholder:text-[#637593] focus:border-[#1b52df] focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={aiLoading}
                aria-label={isListening ? 'Parar gravação de voz' : 'Lançar por comando de voz'}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:flex-none ${
                  isListening
                    ? 'animate-pulse bg-rose-600 text-white hover:bg-rose-700'
                    : 'border border-[#1b52df]/30 bg-white text-[#1b52df] hover:bg-[#eaf0ff]'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="h-3.5 w-3.5" />
                    <span>Ouvindo...</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" />
                    <span>Falar</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleParseWithAI()}
                disabled={aiLoading}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1b52df] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1644bd] disabled:opacity-60 sm:flex-none"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Interpretando...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Preencher</span>
                  </>
                )}
              </button>
            </div>
          </div>
          {aiError && (
            <p className="mt-2 text-xs font-medium text-rose-600">{aiError}</p>
          )}
        </div>

        {/* Formulário manual */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Tipo */}
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#e2e9f4] bg-[#f4f7fc] p-1">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                type === 'expense'
                  ? 'bg-white text-rose-600 shadow-xs'
                  : 'text-[#52627f]'
              }`}
            >
              Despesa
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                if (paymentMethod === 'credit') setPaymentMethod('pix');
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                type === 'income'
                  ? 'bg-white text-emerald-600 shadow-xs'
                  : 'text-[#52627f]'
              }`}
            >
              Receita
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                Valor (R$)
              </label>
              <input
                type="text"
                required
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0,00"
                className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm font-semibold text-[#132348] focus:border-[#1b52df] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                Data
              </label>
              <input
                type="date"
                required
                value={dateISO}
                onChange={(e) => setDateISO(e.target.value)}
                className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#52627f]">
              Descrição
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Supermercado Extra"
              className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                Categoria
              </label>
              <select
                value={effectiveCategoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
              >
                {availableCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                Forma de pagamento
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as PaymentMethod)
                }
                className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
              >
                <option value="pix">Pix</option>
                <option value="debit">Débito</option>
                {type === 'expense' && (
                  <option value="credit">Cartão de crédito</option>
                )}
                <option value="cash">Dinheiro</option>
                <option value="transfer">Transferência</option>
              </select>
            </div>
          </div>

          {isCreditMode ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                  Cartão de crédito
                </label>
                <select
                  value={creditCardId}
                  onChange={(e) => setCreditCardId(e.target.value)}
                  className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                >
                  {state.creditCards.map((card) => (
                    <option key={card.id} value={card.id}>
                      {card.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                  Parcelas
                </label>
                <input
                  type="number"
                  min={1}
                  max={48}
                  value={installments}
                  onChange={(e) =>
                    setInstallments(
                      Math.max(1, Number.parseInt(e.target.value, 10) || 1)
                    )
                  }
                  className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                  Conta
                </label>
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                >
                  {state.accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#e2e9f4] px-3 py-2.5 text-sm text-[#132348]">
                <input
                  type="checkbox"
                  checked={paid}
                  onChange={(e) => setPaid(e.target.checked)}
                  className="h-4 w-4 accent-[#1b52df]"
                />
                <span>{type === 'income' ? 'Já recebido' : 'Já pago'}</span>
              </label>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#e2e9f4] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#e2e9f4] px-4 py-2.5 text-xs font-semibold text-[#52627f] hover:bg-[#f4f7fc]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1b52df] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1644bd]"
            >
              Salvar lançamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
