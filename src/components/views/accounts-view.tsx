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
  savings: 'PoupanÃ§a',
  wallet: 'Carteira',
  investment: 'Investimentos',
};

const COLOR_PRESETS = ['#2f6bff', '#820AD1', '#EC7000', '#3B82F6', '#e05260', '#F59E0B'];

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
  const [accColor, setAccColor] = useState('#2f6bff');

  const [showCardForm, setShowCardForm] = useState(false);
  const [cardName, setCardName] = useState('');
  const [cardBrand, setCardBrand] = useState<CreditCard['brand']>('mastercard');
  const [cardLimit, setCardLimit] = useState('5000,00');
  const [cardClosingDay, setCardClosingDay] = useState('25');
  const [cardDueDay, setCardDueDay] = useState('2');
  const [cardColor, setCardColor] = useState('#820AD1');

  const maskValue = (cents: number) =>
    hideBalances ? 'R$ â€¢â€¢â€¢â€¢â€¢â€¢' : formatBRL(cents);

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
      {/* CabeÃ§alho */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3f4f2]">
            Contas e cartÃµes
          </h1>
          <p className="text-sm text-[#9ca39b]">
            Saldos bancÃ¡rios e faturas referentes a {formatMonthLabel(selectedMonth)}.
          </p>
        </div>

        {onOpenImport && (
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl border border-[#2f6bff]/60 bg-[#1a1b19] px-3.5 py-2 text-xs font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/15 sm:self-auto"
          >
            <Upload className="h-4 w-4" />
            <span>Importar extrato CSV/OFX</span>
          </button>
        )}
      </div>

      {/* SeÃ§Ã£o Contas */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-[#60a5fa]" />
            <h2 className="text-lg font-bold text-[#f3f4f2]">Contas bancÃ¡rias</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAccountForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f6bff]/60 bg-[#2f6bff]/10 px-3.5 py-2 text-xs font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/20"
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
            className="rounded-2xl border border-[#2f6bff]/40 bg-[#1a1b19] p-5"
          >
            <h3 className="mb-4 text-sm font-bold text-[#f3f4f2]">
              Adicionar nova conta
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                  Nome da conta
                </label>
                <input
                  type="text"
                  required
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder="Ex: Conta Inter"
                  className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                  InstituiÃ§Ã£o
                </label>
                <input
                  type="text"
                  value={accInstitution}
                  onChange={(e) => setAccInstitution(e.target.value)}
                  placeholder="Ex: Banco Inter"
                  className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                  Tipo
                </label>
                <select
                  value={accType}
                  onChange={(e) => setAccType(e.target.value as Account['type'])}
                  className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
                >
                  <option value="checking">Conta corrente</option>
                  <option value="savings">PoupanÃ§a</option>
                  <option value="wallet">Carteira</option>
                  <option value="investment">Investimentos</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                  Saldo inicial (R$)
                </label>
                <input
                  type="text"
                  value={accBalance}
                  onChange={(e) => setAccBalance(e.target.value)}
                  placeholder="0,00"
                  className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#9ca39b]">Cor:</span>
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAccColor(c)}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      accColor === c
                        ? 'scale-110 border-[#f3f4f2]'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Cor ${c}`}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#2f6bff] px-4 py-2 text-xs font-bold text-[#111210] transition-colors hover:bg-[#2457d6]"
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
              className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-5 transition-colors hover:border-[#2f6bff]/40"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: acc.color }}
                  >
                    {acc.type === 'wallet' ? (
                      <Wallet className="h-5 w-5" />
                    ) : (
                      <Landmark className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#f3f4f2]">{acc.name}</p>
                    <p className="text-xs text-[#737a72]">
                      {acc.institution} â€¢ {ACCOUNT_TYPE_LABELS[acc.type]}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-[#2a2c29] pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#737a72]">
                  Saldo atual
                </p>
                <p
                  className={`mt-0.5 text-xl font-bold ${
                    acc.balanceCents >= 0 ? 'text-[#60a5fa]' : 'text-[#f06573]'
                  }`}
                >
                  {maskValue(acc.balanceCents)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SeÃ§Ã£o CartÃµes de CrÃ©dito */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCardIcon className="h-5 w-5 text-[#60a5fa]" />
            <h2 className="text-lg font-bold text-[#f3f4f2]">
              CartÃµes de crÃ©dito
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowCardForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f6bff]/60 bg-[#2f6bff]/10 px-3.5 py-2 text-xs font-semibold text-[#60a5fa] transition-colors hover:bg-[#2f6bff]/20"
          >
            {showCardForm ? (
              <>
                <X className="h-3.5 w-3.5" />
                <span>Cancelar</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>Novo cartÃ£o</span>
              </>
            )}
          </button>
        </div>

        {showCardForm && (
          <form
            onSubmit={handleCreateCard}
            className="rounded-2xl border border-[#2f6bff]/40 bg-[#1a1b19] p-5"
          >
            <h3 className="mb-4 text-sm font-bold text-[#f3f4f2]">
              Adicionar novo cartÃ£o de crÃ©dito
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                  Nome do cartÃ£o
                </label>
                <input
                  type="text"
                  required
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  placeholder="Ex: Inter Black"
                  className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                  Bandeira
                </label>
                <select
                  value={cardBrand}
                  onChange={(e) =>
                    setCardBrand(e.target.value as CreditCard['brand'])
                  }
                  className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
                >
                  <option value="mastercard">Mastercard</option>
                  <option value="visa">Visa</option>
                  <option value="elo">Elo</option>
                  <option value="other">Outra</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                  Limite (R$)
                </label>
                <input
                  type="text"
                  value={cardLimit}
                  onChange={(e) => setCardLimit(e.target.value)}
                  placeholder="5000,00"
                  className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-3 py-2 text-sm text-[#f3f4f2] placeholder:text-[#737a72] focus:border-[#2f6bff] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                    Fecha dia
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={cardClosingDay}
                    onChange={(e) => setCardClosingDay(e.target.value)}
                    className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-2.5 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#9ca39b]">
                    Vence dia
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={cardDueDay}
                    onChange={(e) => setCardDueDay(e.target.value)}
                    className="w-full rounded-xl border border-[#2a2c29] bg-[#222421] px-2.5 py-2 text-sm text-[#f3f4f2] focus:border-[#2f6bff] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#9ca39b]">Cor:</span>
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCardColor(c)}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      cardColor === c
                        ? 'scale-110 border-[#f3f4f2]'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Cor ${c}`}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#2f6bff] px-4 py-2 text-xs font-bold text-[#111210] transition-colors hover:bg-[#2457d6]"
              >
                Salvar cartÃ£o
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
                className="rounded-2xl border border-[#2a2c29] bg-[#1a1b19] p-5"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: card.color }}
                    >
                      <CreditCardIcon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#f3f4f2]">
                        {card.cardName}
                      </p>
                      <p className="text-xs uppercase text-[#737a72]">
                        {card.brand} â€¢ Fecha dia {card.closingDay} â€¢ Vence dia{' '}
                        {card.dueDay}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#222421] px-2.5 py-1 text-xs font-semibold text-[#9ca39b]">
                    {card.usagePercentage.toFixed(1)}% usado
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#737a72]">
                      Fatura atual
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-[#f06573]">
                      {maskValue(card.invoiceCents)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#737a72]">
                      Limite disponÃ­vel
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-[#60a5fa]">
                      {maskValue(card.availableLimitCents)}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#222421]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor:
                          pct > 85 ? '#e05260' : card.color,
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-right text-[11px] text-[#737a72]">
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
