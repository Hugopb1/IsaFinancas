'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Divide,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AIProviderId,
  AIRouteResponse,
  AIUserKeys,
  FinanceState,
  ParsedTransactionData,
  PaymentMethod,
  Transaction,
} from '@/types/finance';
import {
  formatBRL,
  formatMonthLabel,
  getCardInvoiceMonth,
  parseBRLInputToCents,
  shiftMonth,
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
  initialTransaction?: Transaction | null;
  onUpdate?: (transactionId: string, input: CreateTransactionInput) => void;
}

interface SplitRowState {
  id: string;
  personName: string;
  amountStr: string;
  paid?: boolean;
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
  initialTransaction,
  onUpdate,
}: NewTransactionModalProps) {
  const isEditing = Boolean(initialTransaction);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [providerUsed, setProviderUsed] = useState<AIProviderId | null>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  const [type, setType] = useState<'income' | 'expense'>(() =>
    initialTransaction?.type === 'income' ? 'income' : 'expense'
  );
  const [amountStr, setAmountStr] = useState(() =>
    initialTransaction
      ? (initialTransaction.amountCents / 100).toFixed(2).replace('.', ',')
      : ''
  );
  const [description, setDescription] = useState(
    () => initialTransaction?.description ?? ''
  );
  const [categoryId, setCategoryId] = useState(
    () =>
      initialTransaction?.categoryId ??
      state.categories.find((c) => c.type === 'expense')?.id ??
      ''
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    () => initialTransaction?.paymentMethod ?? 'pix'
  );
  const [accountId, setAccountId] = useState(
    () => initialTransaction?.accountId ?? state.accounts[0]?.id ?? ''
  );
  const [creditCardId, setCreditCardId] = useState(
    () => initialTransaction?.creditCardId ?? state.creditCards[0]?.id ?? ''
  );
  const [installments, setInstallments] = useState(
    () => initialTransaction?.totalInstallments ?? 1
  );
  const [dateISO, setDateISO] = useState(
    () => initialTransaction?.dateISO ?? getTodayLocalISO()
  );
  const [invoiceMonthOverride, setInvoiceMonthOverride] = useState<string | null>(
    () =>
      initialTransaction && initialTransaction.paymentMethod === 'credit'
        ? initialTransaction.competenceMonth
        : null
  );
  const [paid, setPaid] = useState(() =>
    initialTransaction ? initialTransaction.paid : true
  );
  const [enableSplits, setEnableSplits] = useState(() =>
    Boolean(initialTransaction?.splits && initialTransaction.splits.length > 0)
  );
  const [splitRows, setSplitRows] = useState<SplitRowState[]>(() => {
    if (initialTransaction?.splits && initialTransaction.splits.length > 0) {
      return initialTransaction.splits.map((s) => ({
        id: s.id,
        personName: s.personName,
        amountStr: (s.amountCents / 100).toFixed(2).replace('.', ','),
        paid: s.paid,
      }));
    }
    return [{ id: 'split_1', personName: '', amountStr: '' }];
  });

  const knownPeople = useMemo(() => {
    const map = new Map<string, string>();
    for (const tx of state.transactions) {
      if (!tx.splits?.length) continue;
      for (const s of tx.splits) {
        const key = s.personName.trim().toLowerCase();
        if (key && !map.has(key)) {
          map.set(key, s.personName.trim());
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [state.transactions]);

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

  const selectedCard = useMemo(
    () => state.creditCards.find((c) => c.id === creditCardId),
    [state.creditCards, creditCardId]
  );

  const purchaseMonth = dateISO.slice(0, 7);
  const nextPurchaseMonth = shiftMonth(purchaseMonth, 1);
  const predictedInvoiceMonth = selectedCard
    ? getCardInvoiceMonth(dateISO, selectedCard.closingDay)
    : purchaseMonth;

  const invoiceMonthOptions = useMemo(() => {
    const opts = [purchaseMonth, nextPurchaseMonth];
    if (invoiceMonthOverride && !opts.includes(invoiceMonthOverride)) {
      opts.push(invoiceMonthOverride);
      opts.sort();
    }
    return opts;
  }, [purchaseMonth, nextPurchaseMonth, invoiceMonthOverride]);

  const effectiveInvoiceMonth = invoiceMonthOverride ?? predictedInvoiceMonth;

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
      setInvoiceMonthOverride(null);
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

  const handleToggleSplits = (checked: boolean) => {
    setEnableSplits(checked);
    if (checked && splitRows.length === 0) {
      setSplitRows([
        { id: `split_${Date.now()}`, personName: '', amountStr: '' },
      ]);
    }
  };

  const handleAddSplitRow = () => {
    setSplitRows((prev) => [
      ...prev,
      {
        id: `split_${Date.now()}_${prev.length + 1}`,
        personName: '',
        amountStr: '',
      },
    ]);
  };

  const handleRemoveSplitRow = (rowId: string) => {
    setSplitRows((prev) => {
      const next = prev.filter((row) => row.id !== rowId);
      if (next.length === 0) {
        return [{ id: `split_${Date.now()}`, personName: '', amountStr: '' }];
      }
      return next;
    });
  };

  const handleUpdateSplitRow = (
    rowId: string,
    field: 'personName' | 'amountStr',
    value: string
  ) => {
    setSplitRows((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row))
    );
  };

  const handleDivideEqually = () => {
    const totalCents = parseBRLInputToCents(amountStr);
    if (totalCents <= 0 || splitRows.length === 0) return;

    const peopleIncludingMe = splitRows.length + 1;
    const shareCents = Math.floor(totalCents / peopleIncludingMe);
    const formatted = (shareCents / 100).toFixed(2).replace('.', ',');

    setSplitRows((prev) =>
      prev.map((row) => ({ ...row, amountStr: formatted }))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountCents = parseBRLInputToCents(amountStr);
    if (!description.trim() || amountCents <= 0 || !effectiveCategoryId) return;

    const isCredit = paymentMethod === 'credit' && type === 'expense';
    const validSplits =
      type === 'expense' && enableSplits
        ? splitRows
            .map((row) => ({
              id: row.id.startsWith('split_') ? undefined : row.id,
              personName: row.personName.trim(),
              amountCents: parseBRLInputToCents(row.amountStr),
              paid: row.paid,
            }))
            .filter((s) => s.personName.length > 0 && s.amountCents > 0)
        : [];

    const payload: CreateTransactionInput = {
      type,
      description: description.trim(),
      amountCents,
      dateISO,
      categoryId: effectiveCategoryId,
      paymentMethod:
        type === 'income' && paymentMethod === 'credit' ? 'pix' : paymentMethod,
      accountId: isCredit ? undefined : accountId || undefined,
      creditCardId: isCredit ? creditCardId || undefined : undefined,
      installments: isCredit && !isEditing ? installments : 1,
      paid: isCredit
        ? initialTransaction
          ? initialTransaction.paid
          : false
        : paid,
      competenceMonthOverride: isCredit ? effectiveInvoiceMonth : undefined,
      splits: validSplits.length > 0 ? validSplits : undefined,
    };

    if (initialTransaction && onUpdate) {
      onUpdate(initialTransaction.id, payload);
    } else {
      onSubmit(payload);
    }
    onClose();
  };

  const isCreditMode = paymentMethod === 'credit' && type === 'expense';
  const totalAmountCents = parseBRLInputToCents(amountStr);
  const totalSplitsCents = splitRows.reduce(
    (sum, row) => sum + Math.max(0, parseBRLInputToCents(row.amountStr)),
    0
  );
  const myShareCents = Math.max(0, totalAmountCents - totalSplitsCents);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[#2a2c29] bg-[#1a1b19] p-5 text-[#f3f4f2] shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between border-b border-[#2a2c29] pb-3.5">
          <h2 className="text-lg font-bold text-[#f3f4f2]">
            {isEditing ? 'Editar lançamento' : 'Novo lançamento'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-xl p-1.5 text-[#737a72] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Caixa Agente IA */}
        {!isEditing && (
          <div className="mt-4 rounded-2xl border border-[#2653c4]/60 bg-[#2f6bff]/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="ai-tx-input"
              className="flex items-center gap-1.5 text-xs font-bold text-[#60a5fa]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Preencher com Agente IA</span>
            </label>
            {providerUsed && (
              <span className="rounded-full bg-[#2f6bff] px-2.5 py-0.5 text-[10px] font-bold text-[#111210]">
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
              className="flex-1 rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={aiLoading}
                aria-label={isListening ? 'Parar gravação de voz' : 'Lançar por comando de voz'}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:flex-none ${
                  isListening
                    ? 'animate-pulse bg-[#e05260] text-white hover:bg-[#c9414f]'
                    : 'border border-[#2f6bff]/50 bg-[#1a1b19] text-[#60a5fa] hover:bg-[#2f6bff]/15'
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
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2f6bff] px-4 py-2 text-xs font-bold text-[#111210] transition-colors hover:bg-[#2457d6] disabled:opacity-60 sm:flex-none"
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
            <p className="mt-2 text-xs font-medium text-[#f06573]">{aiError}</p>
          )}
        </div>
        )}

        {/* Formulário manual */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Tipo */}
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#2a2c29] bg-[#222421] p-1">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                type === 'expense'
                  ? 'bg-[#e05260] text-white shadow-xs'
                  : 'text-[#9ca39b] hover:text-[#f3f4f2]'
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
              className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                type === 'income'
                  ? 'bg-[#2f6bff] text-[#111210] shadow-xs'
                  : 'text-[#9ca39b] hover:text-[#f3f4f2]'
              }`}
            >
              Receita
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                Valor (R$)
              </label>
              <input
                type="text"
                required
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0,00"
                className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm font-semibold text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                Data
              </label>
              <input
                type="date"
                required
                value={dateISO}
                onChange={(e) => {
                  setDateISO(e.target.value);
                  setInvoiceMonthOverride(null);
                }}
                className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
              Descrição
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Supermercado Extra"
              className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                Categoria
              </label>
              <select
                value={effectiveCategoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
              >
                {availableCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                Forma de pagamento
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as PaymentMethod)
                }
                className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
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
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                    Cartão de crédito
                  </label>
                  <select
                    value={creditCardId}
                    onChange={(e) => {
                      setCreditCardId(e.target.value);
                      setInvoiceMonthOverride(null);
                    }}
                    className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
                  >
                    {state.creditCards.length === 0 ? (
                      <option value="">
                        Cartão avulso (sem cartão cadastrado)
                      </option>
                    ) : (
                      state.creditCards.map((card) => (
                        <option key={card.id} value={card.id}>
                          {card.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                    Mês da fatura
                  </label>
                  <select
                    value={effectiveInvoiceMonth}
                    onChange={(e) => setInvoiceMonthOverride(e.target.value)}
                    className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
                  >
                    {invoiceMonthOptions.map((monthKey) => (
                      <option key={monthKey} value={monthKey}>
                        {formatMonthLabel(monthKey)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!isEditing && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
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
                    className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                  Conta
                </label>
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
                >
                  {state.accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2.5 text-sm text-[#f3f4f2]">
                <input
                  type="checkbox"
                  checked={paid}
                  onChange={(e) => setPaid(e.target.checked)}
                  className="h-4 w-4 accent-[#2f6bff]"
                />
                <span>{type === 'income' ? 'Já recebido' : 'Já pago'}</span>
              </label>
            </div>
          )}

          {/* Seção recolhível: Dividir gasto com outras pessoas */}
          {type === 'expense' && (
            <div className="rounded-2xl border border-[#2a2c29] bg-[#161715] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#f3f4f2]">
                  <input
                    type="checkbox"
                    checked={enableSplits}
                    onChange={(e) => handleToggleSplits(e.target.checked)}
                    className="h-4 w-4 accent-[#2f6bff]"
                  />
                  <Users className="h-4 w-4 text-[#60a5fa]" />
                  <span>Dividir este gasto com outras pessoas</span>
                </label>
              </div>

              {enableSplits && (
                <div className="mt-3.5 space-y-3 border-t border-[#262825] pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[#737a72]">
                      Informe quem vai te reembolsar e o valor de cada pessoa
                    </span>
                    <button
                      type="button"
                      onClick={handleDivideEqually}
                      disabled={totalAmountCents <= 0}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#2f6bff]/50 bg-[#2f6bff]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/20 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Divide className="h-3.5 w-3.5" />
                      <span>Dividir igualmente (incluindo eu)</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {splitRows.map((row, index) => (
                      <div
                        key={row.id}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          list="known-split-people"
                          value={row.personName}
                          onChange={(e) =>
                            handleUpdateSplitRow(row.id, 'personName', e.target.value)
                          }
                          placeholder={`Pessoa ${index + 1} (ex: Tia, Mãe)`}
                          className="min-w-0 flex-1 rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-xs text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={row.amountStr}
                          onChange={(e) =>
                            handleUpdateSplitRow(row.id, 'amountStr', e.target.value)
                          }
                          placeholder="0,00"
                          className="w-28 shrink-0 rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-right text-xs font-semibold text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSplitRow(row.id)}
                          aria-label="Remover pessoa"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#737a72] transition-colors hover:bg-[#222421] hover:text-[#f06573]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {knownPeople.length > 0 && (
                    <datalist id="known-split-people">
                      {knownPeople.map((name) => (
                        <option key={name} value={name} />
                      ))}
                    </datalist>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleAddSplitRow}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/10"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Adicionar pessoa</span>
                    </button>

                    {totalAmountCents > 0 && (
                      <p className="text-[11px] text-[#9ca39b]">
                        A cobrar:{' '}
                        <strong className="text-[#60a5fa]">
                          {formatBRL(totalSplitsCents)}
                        </strong>{' '}
                        • Sua parte:{' '}
                        <strong className="text-[#f3f4f2]">
                          {formatBRL(myShareCents)}
                        </strong>
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#2a2c29] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#2a2c29] bg-[#222421] px-4 py-2.5 text-xs font-semibold text-[#9ca39b] transition-colors hover:text-[#f3f4f2]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`rounded-xl px-5 py-2.5 text-xs font-bold transition-colors ${
                type === 'expense'
                  ? 'bg-[#e05260] text-white hover:bg-[#c9414f]'
                  : 'bg-[#2f6bff] text-[#111210] hover:bg-[#2457d6]'
              }`}
            >
              {isEditing ? 'Salvar alterações' : 'Salvar lançamento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
