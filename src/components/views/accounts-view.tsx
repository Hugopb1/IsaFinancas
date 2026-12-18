'use client';

import { useState } from 'react';
import {
  CreditCard as CreditCardIcon,
  Landmark,
  Plus,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import type { Account, CreditCard, FinanceState } from '@/types/finance';
import {
  formatBRL,
  formatMonthLabel,
  parseBRLInputToCents,
  type MonthSummary,
} from '@/lib/finance-utils';

interface AccountsViewProps {
  state: FinanceState;
  selectedMonth: string;
  monthSummary: MonthSummary;
  hideBalances: boolean;
  onAddAccount: (input: Omit<Account, 'id'>) => void;
  onAddCreditCard: (input: Omit<CreditCard, 'id'>) => void;
  onOpenImport?: () => void;
}

const ACCOUNT_TYPE_LABELS: Record<Account['type'], string> = {
  checking: 'Conta corrente',
  savings: 'Poupança',
  wallet: 'Carteira',
  investment: 'Investimentos',
};

const COLOR_PRESETS = ['#1b52df', '#820AD1', '#EC7000', '#10B981', '#EC4899', '#132348'];

export function AccountsView({
  state,
  selectedMonth,
  monthSummary,
  hideBalances,
  onAddAccount,
  onAddCreditCard,
  onOpenImport,
}: AccountsViewProps) {
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [accName, setAccName] = useState('');
  const [accInstitution, setAccInstitution] = useState('');
  const [accType, setAccType] = useState<Account['type']>('checking');
  const [accBalance, setAccBalance] = useState('0,00');
  const [accColor, setAccColor] = useState('#1b52df');

  const [showCardForm, setShowCardForm] = useState(false);
  const [cardName, setCardName] = useState('');
  const [cardBrand, setCardBrand] = useState<CreditCard['brand']>('mastercard');
  const [cardLimit, setCardLimit] = useState('5000,00');
  const [cardClosingDay, setCardClosingDay] = useState('25');
  const [cardDueDay, setCardDueDay] = useState('2');
  const [cardColor, setCardColor] = useState('#820AD1');

  const maskValue = (cents: number) =>
    hideBalances ? 'R$ ••••••' : formatBRL(cents);

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName.trim()) return;
    onAddAccount({
      name: accName.trim(),
      institution: accInstitution.trim() || 'Banco',
      type: accType,
      balanceCents: parseBRLInputToCents(accBalance),
      color: accColor,
    });
    setAccName('');
    setAccInstitution('');
    setAccBalance('0,00');
    setShowAccountForm(false);
  };

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName.trim()) return;
    const closing = Math.min(31, Math.max(1, Number.parseInt(cardClosingDay, 10) || 25));
    const due = Math.min(31, Math.max(1, Number.parseInt(cardDueDay, 10) || 2));
    onAddCreditCard({
      name: cardName.trim(),
      brand: cardBrand,
      limitCents: Math.max(10000, parseBRLInputToCents(cardLimit)),
      closingDay: closing,
      dueDay: due,
      color: cardColor,
    });
    setCardName('');
    setCardLimit('5000,00');
    setShowCardForm(false);
  };

  return (
    <div className="space-y-8">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132348]">
            Contas e cartões
          </h1>
          <p className="text-sm text-[#52627f]">
            Saldos bancários e faturas referentes a {formatMonthLabel(selectedMonth)}.
          </p>
        </div>

        {onOpenImport && (
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl border border-[#e2e9f4] bg-white px-3.5 py-2 text-xs font-semibold text-[#132348] transition-colors hover:border-[#1b52df]/40 hover:bg-[#eaf0ff]/60 hover:text-[#1b52df] sm:self-auto"
          >
            <Upload className="h-4 w-4 text-[#1b52df]" />
            <span>Importar extrato CSV/OFX</span>
          </button>
        )}
      </div>

      {/* Seção Contas */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-[#1b52df]" />
            <h2 className="text-lg font-bold text-[#132348]">Contas bancárias</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAccountForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#eaf0ff] px-3.5 py-2 text-xs font-semibold text-[#1b52df] transition-colors hover:bg-[#dce6ff]"
          >
            {showAccountForm ? (
              <>
                <X className="h-3.5 w-3.5" />
                <span>Cancelar</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>Nova conta</span>
              </>
            )}
          </button>
        </div>

        {showAccountForm && (
          <form
            onSubmit={handleCreateAccount}
            className="rounded-2xl border border-[#1b52df]/30 bg-white p-5 shadow-xs"
          >
            <h3 className="mb-4 text-sm font-bold text-[#132348]">
              Adicionar nova conta
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                  Nome da conta
                </label>
                <input
                  type="text"
                  required
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder="Ex: Conta Inter"
                  className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                  Instituição
                </label>
                <input
                  type="text"
                  value={accInstitution}
                  onChange={(e) => setAccInstitution(e.target.value)}
                  placeholder="Ex: Banco Inter"
                  className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                  Tipo
                </label>
                <select
                  value={accType}
                  onChange={(e) => setAccType(e.target.value as Account['type'])}
                  className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                >
                  <option value="checking">Conta corrente</option>
                  <option value="savings">Poupança</option>
                  <option value="wallet">Carteira</option>
                  <option value="investment">Investimentos</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                  Saldo inicial (R$)
                </label>
                <input
                  type="text"
                  value={accBalance}
                  onChange={(e) => setAccBalance(e.target.value)}
                  placeholder="0,00"
                  className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#52627f]">Cor:</span>
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAccColor(c)}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      accColor === c
                        ? 'scale-110 border-[#132348]'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Cor ${c}`}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#1b52df] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1644bd]"
              >
                Salvar conta
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {state.accounts.map((acc) => (
            <div
              key={acc.id}
              className="rounded-2xl border border-[#e2e9f4] bg-white p-5 transition-shadow hover:shadow-xs"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: acc.color }}
                  >
                    {acc.type === 'wallet' ? (
                      <Wallet className="h-5 w-5" />
                    ) : (
                      <Landmark className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#132348]">{acc.name}</p>
                    <p className="text-xs text-[#637593]">
                      {acc.institution} • {ACCOUNT_TYPE_LABELS[acc.type]}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-[#e2e9f4] pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#637593]">
                  Saldo atual
                </p>
                <p
                  className={`mt-0.5 text-xl font-bold ${
                    acc.balanceCents >= 0 ? 'text-[#132348]' : 'text-rose-600'
                  }`}
                >
                  {maskValue(acc.balanceCents)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Seção Cartões de Crédito */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCardIcon className="h-5 w-5 text-[#1b52df]" />
            <h2 className="text-lg font-bold text-[#132348]">
              Cartões de crédito
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowCardForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#eaf0ff] px-3.5 py-2 text-xs font-semibold text-[#1b52df] transition-colors hover:bg-[#dce6ff]"
          >
            {showCardForm ? (
              <>
                <X className="h-3.5 w-3.5" />
                <span>Cancelar</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>Novo cartão</span>
              </>
            )}
          </button>
        </div>

        {showCardForm && (
          <form
            onSubmit={handleCreateCard}
            className="rounded-2xl border border-[#1b52df]/30 bg-white p-5 shadow-xs"
          >
            <h3 className="mb-4 text-sm font-bold text-[#132348]">
              Adicionar novo cartão de crédito
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                  Nome do cartão
                </label>
                <input
                  type="text"
                  required
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  placeholder="Ex: Inter Black"
                  className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                  Bandeira
                </label>
                <select
                  value={cardBrand}
                  onChange={(e) =>
                    setCardBrand(e.target.value as CreditCard['brand'])
                  }
                  className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                >
                  <option value="mastercard">Mastercard</option>
                  <option value="visa">Visa</option>
                  <option value="elo">Elo</option>
                  <option value="other">Outra</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                  Limite (R$)
                </label>
                <input
                  type="text"
                  value={cardLimit}
                  onChange={(e) => setCardLimit(e.target.value)}
                  placeholder="5000,00"
                  className="w-full rounded-xl border border-[#e2e9f4] px-3 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                    Fecha dia
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={cardClosingDay}
                    onChange={(e) => setCardClosingDay(e.target.value)}
                    className="w-full rounded-xl border border-[#e2e9f4] px-2.5 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#52627f]">
                    Vence dia
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={cardDueDay}
                    onChange={(e) => setCardDueDay(e.target.value)}
                    className="w-full rounded-xl border border-[#e2e9f4] px-2.5 py-2 text-sm text-[#132348] focus:border-[#1b52df] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#52627f]">Cor:</span>
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCardColor(c)}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      cardColor === c
                        ? 'scale-110 border-[#132348]'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Cor ${c}`}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#1b52df] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1644bd]"
              >
                Salvar cartão
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {monthSummary.cardInvoices.map((card) => {
            const pct = Math.min(100, card.usagePercentage);
            return (
              <div
                key={card.cardId}
                className="rounded-2xl border border-[#e2e9f4] bg-white p-5"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: card.color }}
                    >
                      <CreditCardIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#132348]">
                        {card.cardName}
                      </p>
                      <p className="text-xs uppercase text-[#637593]">
                        {card.brand} • Fecha dia {card.closingDay} • Vence dia{' '}
                        {card.dueDay}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#f4f7fc] px-2.5 py-1 text-xs font-semibold text-[#52627f]">
                    {card.usagePercentage.toFixed(1)}% usado
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#637593]">
                      Fatura atual
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-[#132348]">
                      {maskValue(card.invoiceCents)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#637593]">
                      Limite disponível
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-emerald-600">
                      {maskValue(card.availableLimitCents)}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f4f7fc]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor:
                          pct > 85 ? '#EF4444' : card.color,
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-right text-[11px] text-[#637593]">
                    Limite total: {maskValue(card.limitCents)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
