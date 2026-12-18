'use client';

import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  CreditCard as CreditCardIcon,
  FileSpreadsheet,
  Info,
  Landmark,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import type { FinanceState } from '@/types/finance';
import { formatBRL, type CreateTransactionInput } from '@/lib/finance-utils';
import {
  parseBankStatement,
  type ImportedTransactionCandidate,
  type StatementParseResult,
} from '@/lib/statement-import';

interface ImportStatementModalProps {
  open: boolean;
  onClose: () => void;
  state: FinanceState;
  onImportBatch: (inputs: CreateTransactionInput[]) => void;
}

type TargetKind = 'account' | 'card';

function formatDateBR(dateISO: string): string {
  const parts = dateISO.split('-');
  if (parts.length !== 3) return dateISO;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function readFileWithFallback(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (text.includes('\uFFFD')) {
        const fallbackReader = new FileReader();
        fallbackReader.onerror = () => resolve(text);
        fallbackReader.onload = () => {
          resolve(typeof fallbackReader.result === 'string' ? fallbackReader.result : text);
        };
        fallbackReader.readAsText(file, 'ISO-8859-1');
        return;
      }
      resolve(text);
    };
    reader.readAsText(file, 'UTF-8');
  });
}

export function ImportStatementModal({
  open,
  onClose,
  state,
  onImportBatch,
}: ImportStatementModalProps) {
  const [targetKind, setTargetKind] = useState<TargetKind>('account');
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    () => state.accounts[0]?.id ?? ''
  );
  const [selectedCardId, setSelectedCardId] = useState<string>(
    () => state.creditCards[0]?.id ?? ''
  );

  const [fileName, setFileName] = useState<string | null>(null);
  const [rawContent, setRawContent] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<StatementParseResult | null>(null);
  const [items, setItems] = useState<ImportedTransactionCandidate[]>([]);
  const [readError, setReadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const incomeCategories = useMemo(
    () => state.categories.filter((c) => c.type === 'income'),
    [state.categories]
  );
  const expenseCategories = useMemo(
    () => state.categories.filter((c) => c.type === 'expense'),
    [state.categories]
  );

  const selectedItems = useMemo(
    () => items.filter((item) => item.selected),
    [items]
  );

  const summary = useMemo(() => {
    let incomeCents = 0;
    let expenseCents = 0;
    for (const item of selectedItems) {
      if (item.type === 'income') incomeCents += item.amountCents;
      else expenseCents += item.amountCents;
    }
    return {
      selectedCount: selectedItems.length,
      incomeCents,
      expenseCents,
    };
  }, [selectedItems]);

  if (!open) return null;

  const runParse = (content: string, name: string, kind: TargetKind) => {
    const result = parseBankStatement(
      content,
      name,
      state.categories,
      state.transactions,
      kind
    );
    setParseResult(result);
    setItems(result.items);
  };

  const handleTargetKindChange = (nextKind: TargetKind) => {
    setTargetKind(nextKind);
    if (rawContent !== null && fileName !== null) {
      runParse(rawContent, fileName, nextKind);
    }
  };

  const processFile = async (file: File) => {
    setReadError(null);
    try {
      const content = await readFileWithFallback(file);
      setFileName(file.name);
      setRawContent(content);
      runParse(content, file.name, targetKind);
    } catch (err) {
      setReadError(
        err instanceof Error ? err.message : 'Erro ao ler o arquivo selecionado.'
      );
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleResetFile = () => {
    setFileName(null);
    setRawContent(null);
    setParseResult(null);
    setItems([]);
    setReadError(null);
  };

  const handleToggleItem = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const handleCategoryChange = (id: string, categoryId: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, categoryId } : item))
    );
  };

  const handleToggleType = (id: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextType = item.type === 'income' ? 'expense' : 'income';
        const matchingCats =
          nextType === 'income' ? incomeCategories : expenseCategories;
        const fallbackCat =
          matchingCats.find((c) => c.slug === 'outros')?.id ??
          matchingCats[0]?.id ??
          item.categoryId;
        return {
          ...item,
          type: nextType,
          categoryId: fallbackCat,
        };
      })
    );
  };

  const handleSelectAll = () => {
    setItems((prev) => prev.map((item) => ({ ...item, selected: true })));
  };

  const handleUnselectDuplicates = () => {
    setItems((prev) =>
      prev.map((item) =>
        item.isDuplicate ? { ...item, selected: false } : { ...item, selected: true }
      )
    );
  };

  const handleConfirmImport = () => {
    if (selectedItems.length === 0) return;

    const isCard = targetKind === 'card';
    const inputs: CreateTransactionInput[] = selectedItems.map((item) => ({
      type: item.type,
      description: item.description,
      amountCents: item.amountCents,
      dateISO: item.dateISO,
      categoryId: item.categoryId,
      accountId: !isCard && selectedAccountId ? selectedAccountId : undefined,
      creditCardId: isCard && selectedCardId ? selectedCardId : undefined,
      paymentMethod: isCard ? 'credit' : 'debit',
      paid: !isCard,
    }));

    onImportBatch(inputs);
    onClose();
  };

  const hasAccounts = state.accounts.length > 0;
  const hasCards = state.creditCards.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#132348]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-statement-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-[#e2e9f4] bg-[#f4f7fc] shadow-2xl sm:rounded-3xl">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-[#e2e9f4] bg-white px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf0ff] text-[#1b52df]">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="import-statement-title"
                className="text-base font-bold text-[#132348] sm:text-lg"
              >
                Importar extrato ou fatura (CSV / OFX)
              </h2>
              <p className="text-xs text-[#637593]">
                100% gratuito e local — seus dados não saem do seu navegador.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal de importação"
            className="rounded-xl p-2 text-[#637593] transition-colors hover:bg-[#f4f7fc] hover:text-[#132348]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Conteúdo rolável */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* Passo 1: Escolher destino */}
          <section className="rounded-2xl border border-[#e2e9f4] bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1b52df] text-xs font-bold text-white">
                1
              </span>
              <h3 className="text-sm font-bold text-[#132348]">
                Escolha o destino dos lançamentos
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleTargetKindChange('account')}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  targetKind === 'account'
                    ? 'border-[#1b52df] bg-[#eaf0ff]/60 ring-1 ring-[#1b52df]'
                    : 'border-[#e2e9f4] bg-white hover:bg-[#f4f7fc]/60'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    targetKind === 'account'
                      ? 'bg-[#1b52df] text-white'
                      : 'bg-[#f4f7fc] text-[#52627f]'
                  }`}
                >
                  <Landmark className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#132348]">Conta bancária</p>
                  <p className="text-xs text-[#637593]">
                    Extrato de conta corrente, poupança ou Pix
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTargetKindChange('card')}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  targetKind === 'card'
                    ? 'border-[#1b52df] bg-[#eaf0ff]/60 ring-1 ring-[#1b52df]'
                    : 'border-[#e2e9f4] bg-white hover:bg-[#f4f7fc]/60'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    targetKind === 'card'
                      ? 'bg-[#1b52df] text-white'
                      : 'bg-[#f4f7fc] text-[#52627f]'
                  }`}
                >
                  <CreditCardIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#132348]">Cartão de crédito</p>
                  <p className="text-xs text-[#637593]">
                    Fatura CSV ou OFX (Nubank, Inter, Itaú, etc.)
                  </p>
                </div>
              </button>
            </div>

            {/* Seletor de conta ou cartão */}
            <div className="mt-4">
              {targetKind === 'account' ? (
                hasAccounts ? (
                  <div>
                    <label
                      htmlFor="import-account-select"
                      className="mb-1.5 block text-xs font-semibold text-[#52627f]"
                    >
                      Conta bancária vinculada
                    </label>
                    <select
                      id="import-account-select"
                      value={selectedAccountId}
                      onChange={(e) => setSelectedAccountId(e.target.value)}
                      className="w-full rounded-xl border border-[#e2e9f4] bg-[#f4f7fc]/60 px-3 py-2.5 text-sm text-[#132348] focus:border-[#1b52df] focus:bg-white focus:outline-none"
                    >
                      {state.accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} ({acc.institution})
                        </option>
                      ))}
                      <option value="">Sem conta vinculada</option>
                    </select>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <p>
                      Você ainda não cadastrou nenhuma conta bancária. Pode importar
                      mesmo assim sem conta vinculada (o saldo das contas não será
                      alterado) ou cadastrar uma conta antes em{' '}
                      <strong>Contas e cartões</strong>.
                    </p>
                  </div>
                )
              ) : hasCards ? (
                <div>
                  <label
                    htmlFor="import-card-select"
                    className="mb-1.5 block text-xs font-semibold text-[#52627f]"
                  >
                    Cartão de crédito vinculado
                  </label>
                  <select
                    id="import-card-select"
                    value={selectedCardId}
                    onChange={(e) => setSelectedCardId(e.target.value)}
                    className="w-full rounded-xl border border-[#e2e9f4] bg-[#f4f7fc]/60 px-3 py-2.5 text-sm text-[#132348] focus:border-[#1b52df] focus:bg-white focus:outline-none"
                  >
                    {state.creditCards.map((card) => (
                      <option key={card.id} value={card.id}>
                        {card.name} (Fecha dia {card.closingDay} • Vence dia{' '}
                        {card.dueDay})
                      </option>
                    ))}
                    <option value="">Sem cartão vinculado</option>
                  </select>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p>
                    Você ainda não cadastrou nenhum cartão de crédito. Os lançamentos
                    serão importados como compras no crédito sem cartão vinculado. Se
                    quiser agrupá-los na fatura, cadastre o cartão antes em{' '}
                    <strong>Contas e cartões</strong>.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Passo 2: Upload / Arrastar arquivo */}
          <section className="rounded-2xl border border-[#e2e9f4] bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1b52df] text-xs font-bold text-white">
                  2
                </span>
                <h3 className="text-sm font-bold text-[#132348]">
                  Envie o arquivo do banco
                </h3>
              </div>

              {fileName && (
                <button
                  type="button"
                  onClick={handleResetFile}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#1b52df] transition-colors hover:bg-[#eaf0ff]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Trocar arquivo</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.ofx,.txt,.qfx"
              onChange={handleFileInputChange}
              className="hidden"
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors ${
                isDragging
                  ? 'border-[#1b52df] bg-[#eaf0ff]/70'
                  : fileName
                    ? 'border-[#1b52df]/40 bg-[#f4f7fc]/60 hover:bg-[#eaf0ff]/30'
                    : 'border-[#e2e9f4] bg-[#f4f7fc]/50 hover:border-[#1b52df]/50 hover:bg-[#eaf0ff]/30'
              }`}
            >
              <span className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eaf0ff] text-[#1b52df]">
                <Upload className="h-5 w-5" />
              </span>

              {fileName ? (
                <>
                  <p className="text-sm font-bold text-[#132348]">{fileName}</p>
                  <p className="mt-1 text-xs text-[#52627f]">
                    Formato detectado:{' '}
                    <span className="font-semibold uppercase text-[#1b52df]">
                      {parseResult?.format ?? 'CSV'}
                    </span>{' '}
                    • {items.length} lançamento(s) identificado(s)
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-[#132348]">
                    Arraste o extrato aqui ou{' '}
                    <span className="text-[#1b52df] underline">
                      clique para selecionar
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[#637593]">
                    Suporta arquivos <strong>.CSV</strong>, <strong>.OFX</strong> e{' '}
                    <strong>.TXT</strong> (Nubank, Inter, Itaú, Bradesco, BB, Santander,
                    C6, Mercado Pago e outros)
                  </p>
                </>
              )}
            </div>

            {readError && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{readError}</span>
              </div>
            )}
          </section>

          {/* Passo 3: Prévia dos lançamentos */}
          {parseResult && (
            <section className="rounded-2xl border border-[#e2e9f4] bg-white p-4 sm:p-5">
              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1b52df] text-xs font-bold text-white">
                    3
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#132348]">
                      Revise e confirme os lançamentos
                    </h3>
                    <p className="text-xs text-[#637593]">
                      {summary.selectedCount} de {items.length} selecionado(s)
                      {parseResult.duplicatesCount > 0 &&
                        ` • ${parseResult.duplicatesCount} duplicata(s)`}
                    </p>
                  </div>
                </div>

                {items.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2e9f4] bg-[#f4f7fc] px-3 py-1.5 text-xs font-semibold text-[#132348] transition-colors hover:bg-[#eaf0ff] hover:text-[#1b52df]"
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      <span>Selecionar todos</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleUnselectDuplicates}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2e9f4] bg-white px-3 py-1.5 text-xs font-semibold text-[#52627f] transition-colors hover:bg-[#f4f7fc] hover:text-[#132348]"
                    >
                      <span>Desmarcar duplicados</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Avisos do parser */}
              {parseResult.warnings.length > 0 && (
                <div className="mb-4 space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  {parseResult.warnings.map((warning, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{warning}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Resumo financeiro dos selecionados */}
              {items.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f4f7fc] px-3.5 py-2.5 text-xs text-[#52627f]">
                  <span>
                    Clique no tipo (Receita/Despesa) ou na categoria para ajustar antes de
                    importar.
                  </span>
                  <div className="flex items-center gap-4">
                    <span>
                      Receitas:{' '}
                      <strong className="text-emerald-600">
                        {formatBRL(summary.incomeCents)}
                      </strong>
                    </span>
                    <span>
                      Despesas:{' '}
                      <strong className="text-rose-600">
                        {formatBRL(summary.expenseCents)}
                      </strong>
                    </span>
                  </div>
                </div>
              )}

              {/* Tabela / Lista */}
              {items.length === 0 ? (
                <div className="rounded-xl border border-[#e2e9f4] bg-[#f4f7fc]/50 px-4 py-8 text-center text-sm text-[#52627f]">
                  Nenhum lançamento válido foi encontrado neste arquivo. Tente outro
                  extrato em formato CSV ou OFX.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#e2e9f4]">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#e2e9f4] bg-[#f4f7fc] text-[11px] font-semibold uppercase tracking-wide text-[#637593]">
                        <th className="w-10 px-3 py-2.5 text-center">Sel.</th>
                        <th className="w-24 px-3 py-2.5">Data</th>
                        <th className="px-3 py-2.5">Descrição</th>
                        <th className="w-44 px-3 py-2.5">Categoria</th>
                        <th className="w-24 px-3 py-2.5">Tipo</th>
                        <th className="w-28 px-3 py-2.5 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e9f4] bg-white">
                      {items.map((item) => {
                        const availableCats =
                          item.type === 'income' ? incomeCategories : expenseCategories;
                        const categoryOptions =
                          availableCats.length > 0 ? availableCats : state.categories;
                        const isIncome = item.type === 'income';

                        return (
                          <tr
                            key={item.id}
                            className={`transition-colors ${
                              item.selected
                                ? 'bg-white hover:bg-[#f4f7fc]/50'
                                : 'bg-[#f4f7fc]/40 opacity-65'
                            }`}
                          >
                            <td className="px-3 py-2.5 text-center">
                              <input
                                type="checkbox"
                                checked={item.selected}
                                onChange={() => handleToggleItem(item.id)}
                                aria-label={`Selecionar ${item.description}`}
                                className="h-4 w-4 cursor-pointer rounded border-[#e2e9f4] accent-[#1b52df]"
                              />
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 font-medium text-[#52627f]">
                              {formatDateBR(item.dateISO)}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-[#132348]">
                                  {item.description}
                                </span>
                                {item.isDuplicate && (
                                  <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                    Duplicado
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              <select
                                value={item.categoryId}
                                onChange={(e) =>
                                  handleCategoryChange(item.id, e.target.value)
                                }
                                aria-label={`Categoria de ${item.description}`}
                                className="w-full rounded-lg border border-[#e2e9f4] bg-[#f4f7fc]/70 px-2 py-1 text-xs text-[#132348] focus:border-[#1b52df] focus:bg-white focus:outline-none"
                              >
                                {categoryOptions.map((cat) => (
                                  <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-3 py-2.5">
                              <button
                                type="button"
                                onClick={() => handleToggleType(item.id)}
                                title="Clique para alternar entre Receita e Despesa"
                                className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                                  isIncome
                                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                                }`}
                              >
                                {isIncome ? 'Receita' : 'Despesa'}
                              </button>
                            </td>
                            <td
                              className={`whitespace-nowrap px-3 py-2.5 text-right font-bold ${
                                isIncome ? 'text-emerald-600' : 'text-[#132348]'
                              }`}
                            >
                              {isIncome ? '+' : '-'} {formatBRL(item.amountCents)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Rodapé */}
        <div className="flex flex-col-reverse gap-2 border-t border-[#e2e9f4] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-center text-xs text-[#637593] sm:text-left">
            {targetKind === 'card'
              ? 'Lançamentos de cartão serão adicionados como pendentes na fatura.'
              : 'Lançamentos de conta serão adicionados como pagos e atualizarão o saldo.'}
          </p>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#e2e9f4] bg-white px-4 py-2.5 text-xs font-semibold text-[#52627f] transition-colors hover:bg-[#f4f7fc] hover:text-[#132348]"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={summary.selectedCount === 0}
              onClick={handleConfirmImport}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1b52df] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1644bd] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>
                Importar {summary.selectedCount}{' '}
                {summary.selectedCount === 1 ? 'lançamento' : 'lançamentos'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
