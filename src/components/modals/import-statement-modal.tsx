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
    reader.onerror = () => reject(new Error('NÃ£o foi possÃ­vel ler o arquivo.'));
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-statement-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-[#2a2c29] bg-[#111210] text-[#f3f4f2] shadow-2xl sm:rounded-3xl">
        {/* CabeÃ§alho */}
        <div className="flex items-center justify-between border-b border-[#2a2c29] bg-[#1a1b19] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2f6bff]/15 text-[#60a5fa]">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="import-statement-title"
                className="text-base font-bold text-[#f3f4f2] sm:text-lg"
              >
                Importar extrato ou fatura (CSV / OFX)
              </h2>
              <p className="text-xs text-[#737a72]">
                100% gratuito e local â€” seus dados nÃ£o saem do seu navegador.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal de importaÃ§Ã£o"
            className="rounded-xl p-2 text-[#737a72] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ConteÃºdo rolÃ¡vel */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* Passo 1: Escolher destino */}
          <section className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2f6bff] text-xs font-bold text-[#111210]">
                1
              </span>
              <h3 className="text-sm font-bold text-[#f3f4f2]">
                Escolha o destino dos lanÃ§amentos
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleTargetKindChange('account')}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  targetKind === 'account'
                    ? 'border-[#2f6bff] bg-[#2f6bff]/10 ring-1 ring-[#2f6bff]'
                    : 'border-[#2a2c29] bg-[#222421]/60 hover:bg-[#222421]'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    targetKind === 'account'
                      ? 'bg-[#2f6bff] text-[#111210]'
                      : 'bg-[#1a1b19] text-[#9ca39b]'
                  }`}
                >
                  <Landmark className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#f3f4f2]">Conta bancÃ¡ria</p>
                  <p className="text-xs text-[#737a72]">
                    Extrato de conta corrente, poupanÃ§a ou Pix
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTargetKindChange('card')}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  targetKind === 'card'
                    ? 'border-[#2f6bff] bg-[#2f6bff]/10 ring-1 ring-[#2f6bff]'
                    : 'border-[#2a2c29] bg-[#222421]/60 hover:bg-[#222421]'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    targetKind === 'card'
                      ? 'bg-[#2f6bff] text-[#111210]'
                      : 'bg-[#1a1b19] text-[#9ca39b]'
                  }`}
                >
                  <CreditCardIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#f3f4f2]">CartÃ£o de crÃ©dito</p>
                  <p className="text-xs text-[#737a72]">
                    Fatura CSV ou OFX (Nubank, Inter, ItaÃº, etc.)
                  </p>
                </div>
              </button>
            </div>

            {/* Seletor de conta ou cartÃ£o */}
            <div className="mt-4">
              {targetKind === 'account' ? (
                hasAccounts ? (
                  <div>
                    <label
                      htmlFor="import-account-select"
                      className="mb-1.5 block text-xs font-semibold text-[#9ca39b]"
                    >
                      Conta bancÃ¡ria vinculada
                    </label>
                    <select
                      id="import-account-select"
                      value={selectedAccountId}
                      onChange={(e) => setSelectedAccountId(e.target.value)}
                      className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2.5 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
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
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <p>
                      VocÃª ainda nÃ£o cadastrou nenhuma conta bancÃ¡ria. Pode importar
                      mesmo assim sem conta vinculada (o saldo das contas nÃ£o serÃ¡
                      alterado) ou cadastrar uma conta antes em{' '}
                      <strong>Contas e cartÃµes</strong>.
                    </p>
                  </div>
                )
              ) : hasCards ? (
                <div>
                  <label
                    htmlFor="import-card-select"
                    className="mb-1.5 block text-xs font-semibold text-[#9ca39b]"
                  >
                    CartÃ£o de crÃ©dito vinculado
                  </label>
                  <select
                    id="import-card-select"
                    value={selectedCardId}
                    onChange={(e) => setSelectedCardId(e.target.value)}
                    className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2.5 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
                  >
                    {state.creditCards.map((card) => (
                      <option key={card.id} value={card.id}>
                        {card.name} (Fecha dia {card.closingDay} â€¢ Vence dia{' '}
                        {card.dueDay})
                      </option>
                    ))}
                    <option value="">Sem cartÃ£o vinculado</option>
                  </select>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <p>
                    VocÃª ainda nÃ£o cadastrou nenhum cartÃ£o de crÃ©dito. Os lanÃ§amentos
                    serÃ£o importados como compras no crÃ©dito sem cartÃ£o vinculado. Se
                    quiser agrupÃ¡-los na fatura, cadastre o cartÃ£o antes em{' '}
                    <strong>Contas e cartÃµes</strong>.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Passo 2: Upload / Arrastar arquivo */}
          <section className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2f6bff] text-xs font-bold text-[#111210]">
                  2
                </span>
                <h3 className="text-sm font-bold text-[#f3f4f2]">
                  Envie o arquivo do banco
                </h3>
              </div>

              {fileName && (
                <button
                  type="button"
                  onClick={handleResetFile}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/15"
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
                  ? 'border-[#2f6bff] bg-[#2f6bff]/15'
                  : fileName
                    ? 'border-[#2f6bff]/50 bg-[#222421]/70 hover:bg-[#2f6bff]/10'
                    : 'border-[#2a2c29] bg-[#222421]/50 hover:border-[#2f6bff]/50 hover:bg-[#2f6bff]/10'
              }`}
            >
              <span className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2f6bff]/15 text-[#60a5fa]">
                <Upload className="h-5 w-5" />
              </span>

              {fileName ? (
                <>
                  <p className="text-sm font-bold text-[#f3f4f2]">{fileName}</p>
                  <p className="mt-1 text-xs text-[#9ca39b]">
                    Formato detectado:{' '}
                    <span className="font-semibold uppercase text-[#60a5fa]">
                      {parseResult?.format ?? 'CSV'}
                    </span>{' '}
                    â€¢ {items.length} lanÃ§amento(s) identificado(s)
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-[#f3f4f2]">
                    Arraste o extrato aqui ou{' '}
                    <span className="text-[#60a5fa] underline">
                      clique para selecionar
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[#737a72]">
                    Suporta arquivos <strong className="text-[#9ca39b]">.CSV</strong>,{' '}
                    <strong className="text-[#9ca39b]">.OFX</strong> e{' '}
                    <strong className="text-[#9ca39b]">.TXT</strong> (Nubank, Inter, ItaÃº, Bradesco, BB, Santander,
                    C6, Mercado Pago e outros)
                  </p>
                </>
              )}
            </div>

            {readError && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#e05260]/30 bg-[#e05260]/10 px-3.5 py-2.5 text-xs font-medium text-[#f06573]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{readError}</span>
              </div>
            )}
          </section>

          {/* Passo 3: PrÃ©via dos lanÃ§amentos */}
          {parseResult && (
            <section className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-4 sm:p-5">
              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2f6bff] text-xs font-bold text-[#111210]">
                    3
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#f3f4f2]">
                      Revise e confirme os lanÃ§amentos
                    </h3>
                    <p className="text-xs text-[#737a72]">
                      {summary.selectedCount} de {items.length} selecionado(s)
                      {parseResult.duplicatesCount > 0 &&
                        ` â€¢ ${parseResult.duplicatesCount} duplicata(s)`}
                    </p>
                  </div>
                </div>

                {items.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-1.5 text-xs font-semibold text-[#f3f4f2] transition-colors hover:border-[#2f6bff]/50 hover:text-[#60a5fa]"
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      <span>Selecionar todos</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleUnselectDuplicates}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a2c29] bg-[#1a1b19] px-3 py-1.5 text-xs font-semibold text-[#9ca39b] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
                    >
                      <span>Desmarcar duplicados</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Avisos do parser */}
              {parseResult.warnings.length > 0 && (
                <div className="mb-4 space-y-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  {parseResult.warnings.map((warning, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>{warning}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Resumo financeiro dos selecionados */}
              {items.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#222421] px-3.5 py-2.5 text-xs text-[#9ca39b]">
                  <span>
                    Clique no tipo (Receita/Despesa) ou na categoria para ajustar antes de
                    importar.
                  </span>
                  <div className="flex items-center gap-4">
                    <span>
                      Receitas:{' '}
                      <strong className="text-[#60a5fa]">
                        {formatBRL(summary.incomeCents)}
                      </strong>
                    </span>
                    <span>
                      Despesas:{' '}
                      <strong className="text-[#f06573]">
                        {formatBRL(summary.expenseCents)}
                      </strong>
                    </span>
                  </div>
                </div>
              )}

              {/* Tabela / Lista */}
              {items.length === 0 ? (
                <div className="rounded-xl border border-[#2a2c29] bg-[#222421]/50 px-4 py-8 text-center text-sm text-[#9ca39b]">
                  Nenhum lanÃ§amento vÃ¡lido foi encontrado neste arquivo. Tente outro
                  extrato em formato CSV ou OFX.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#2a2c29]">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#2a2c29] bg-[#222421] text-[11px] font-semibold uppercase tracking-wide text-[#737a72]">
                        <th className="w-10 px-3 py-2.5 text-center">Sel.</th>
                        <th className="w-24 px-3 py-2.5">Data</th>
                        <th className="px-3 py-2.5">DescriÃ§Ã£o</th>
                        <th className="w-44 px-3 py-2.5">Categoria</th>
                        <th className="w-24 px-3 py-2.5">Tipo</th>
                        <th className="w-28 px-3 py-2.5 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2a2c29] bg-[#1a1b19]">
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
                                ? 'bg-[#1a1b19] hover:bg-[#222421]/60'
                                : 'bg-[#111210]/40 opacity-55'
                            }`}
                          >
                            <td className="px-3 py-2.5 text-center">
                              <input
                                type="checkbox"
                                checked={item.selected}
                                onChange={() => handleToggleItem(item.id)}
                                aria-label={`Selecionar ${item.description}`}
                                className="h-4 w-4 cursor-pointer rounded border-[#2a2c29] accent-[#2f6bff]"
                              />
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 font-medium text-[#9ca39b]">
                              {formatDateBR(item.dateISO)}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-[#f3f4f2]">
                                  {item.description}
                                </span>
                                {item.isDuplicate && (
                                  <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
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
                                className="w-full rounded-lg border border-[#2a2c29] bg-[#222421] px-2 py-1 text-xs text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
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
                                    ? 'bg-[#2f6bff]/15 text-[#60a5fa] hover:bg-[#2f6bff]/25'
                                    : 'bg-[#e05260]/15 text-[#f06573] hover:bg-[#e05260]/25'
                                }`}
                              >
                                {isIncome ? 'Receita' : 'Despesa'}
                              </button>
                            </td>
                            <td
                              className={`whitespace-nowrap px-3 py-2.5 text-right font-bold ${
                                isIncome ? 'text-[#60a5fa]' : 'text-[#f06573]'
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

        {/* RodapÃ© */}
        <div className="flex flex-col-reverse gap-2 border-t border-[#2a2c29] bg-[#1a1b19] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-center text-xs text-[#737a72] sm:text-left">
            {targetKind === 'card'
              ? 'LanÃ§amentos de cartÃ£o serÃ£o adicionados como pendentes na fatura.'
              : 'LanÃ§amentos de conta serÃ£o adicionados como pagos e atualizarÃ£o o saldo.'}
          </p>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#2a2c29] bg-[#222421] px-4 py-2.5 text-xs font-semibold text-[#9ca39b] transition-colors hover:text-[#f3f4f2]"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={summary.selectedCount === 0}
              onClick={handleConfirmImport}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2f6bff] px-5 py-2.5 text-xs font-bold text-[#111210] transition-colors hover:bg-[#2457d6] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>
                Importar {summary.selectedCount}{' '}
                {summary.selectedCount === 1 ? 'lanÃ§amento' : 'lanÃ§amentos'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
