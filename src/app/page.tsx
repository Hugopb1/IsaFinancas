'use client';

import { useEffect, useState } from 'react';
import { Calendar, X } from 'lucide-react';
import type { Transaction } from '@/types/finance';
import {
  formatMonthLabel,
  getCardInvoiceMonth,
  type CreateTransactionInput,
} from '@/lib/finance-utils';
import { AppShell, type NavTab } from '@/components/app-shell';
import { DashboardView } from '@/components/views/dashboard-view';
import { TransactionsView } from '@/components/views/transactions-view';
import { SplitsView } from '@/components/views/splits-view';
import { AccountsView } from '@/components/views/accounts-view';
import { ReportsView } from '@/components/views/reports-view';
import { NewTransactionModal } from '@/components/modals/new-transaction-modal';
import { AiAssistantModal } from '@/components/modals/ai-assistant-modal';
import { AccountSettingsModal } from '@/components/modals/account-settings-modal';
import { ImportStatementModal } from '@/components/modals/import-statement-modal';
import { useFinanceStore } from '@/hooks/use-finance-store';

export default function HomePage() {
  const store = useFinanceStore();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [newTxOpen, setNewTxOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [savedMonthToast, setSavedMonthToast] = useState<string | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  useEffect(() => {
    if (!savedMonthToast) return;
    const timer = window.setTimeout(() => {
      setSavedMonthToast(null);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [savedMonthToast]);

  const openNewTransactionModal = () => {
    setEditingTransaction(null);
    setNewTxOpen(true);
  };

  const handleEditTransaction = (tx: Transaction) => {
    setEditingTransaction(tx);
    setNewTxOpen(true);
  };

  const resolveTargetMonth = (input: CreateTransactionInput): string => {
    if (input.competenceMonthOverride) return input.competenceMonthOverride;
    if (
      input.paymentMethod === 'credit' &&
      input.type === 'expense' &&
      input.creditCardId
    ) {
      const card = store.state.creditCards.find(
        (c) => c.id === input.creditCardId
      );
      if (card) {
        return getCardInvoiceMonth(input.dateISO, card.closingDay);
      }
    }
    return input.dateISO.slice(0, 7);
  };

  const handleAddTransaction = (input: CreateTransactionInput) => {
    store.addTransaction(input);
    const targetMonth = resolveTargetMonth(input);
    if (targetMonth !== store.selectedMonth) {
      setSavedMonthToast(targetMonth);
    }
  };

  const handleUpdateTransaction = (
    transactionId: string,
    input: CreateTransactionInput
  ) => {
    store.updateTransaction(transactionId, input);
    const targetMonth = resolveTargetMonth(input);
    if (targetMonth !== store.selectedMonth) {
      setSavedMonthToast(targetMonth);
    }
  };

  const pendingCount = store.state.transactions.filter(
    (tx) => tx.competenceMonth === store.selectedMonth && !tx.paid
  ).length;

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenNewTransaction={openNewTransactionModal}
        onOpenAiAssistant={() => setAiModalOpen(true)}
        onOpenAccountSettings={() => setAccountModalOpen(true)}
        userName={store.state.userName}
        isAuthenticated={Boolean(store.authUser)}
        syncStatus={store.syncStatus}
        pendingCount={pendingCount}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            state={store.state}
            selectedMonth={store.selectedMonth}
            onChangeMonth={store.setSelectedMonth}
            monthSummary={store.monthSummary}
            hideBalances={store.hideBalances}
            onToggleHideBalances={store.toggleHideBalances}
            onTogglePaid={store.togglePaid}
            onEditTransaction={handleEditTransaction}
            onNavigate={setActiveTab}
            onOpenAiAssistant={() => setAiModalOpen(true)}
            onOpenNewTransaction={openNewTransactionModal}
            onOpenImport={() => setImportModalOpen(true)}
            onOpenSplits={() => setActiveTab('splits')}
          />
        )}

        {activeTab === 'transactions' && (
          <TransactionsView
            state={store.state}
            selectedMonth={store.selectedMonth}
            onChangeMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onTogglePaid={store.togglePaid}
            onDeleteTransaction={store.deleteTransaction}
            onEditTransaction={handleEditTransaction}
            onOpenNewTransaction={openNewTransactionModal}
            onOpenImport={() => setImportModalOpen(true)}
          />
        )}

        {activeTab === 'splits' && (
          <SplitsView
            state={store.state}
            selectedMonth={store.selectedMonth}
            onChangeMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onToggleSplitPaid={store.toggleSplitPaid}
            onMarkPersonSplitsPaid={store.markPersonSplitsPaid}
            onOpenNewTransaction={openNewTransactionModal}
          />
        )}

        {activeTab === 'accounts' && (
          <AccountsView
            state={store.state}
            selectedMonth={store.selectedMonth}
            monthSummary={store.monthSummary}
            hideBalances={store.hideBalances}
            onAddAccount={store.addAccount}
            onAddCreditCard={store.addCreditCard}
            onOpenImport={() => setImportModalOpen(true)}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            state={store.state}
            selectedMonth={store.selectedMonth}
            onChangeMonth={store.setSelectedMonth}
            monthSummary={store.monthSummary}
            hideBalances={store.hideBalances}
            onUpdateBudget={store.updateBudget}
          />
        )}
      </AppShell>

      {newTxOpen && (
        <NewTransactionModal
          open={newTxOpen}
          onClose={() => {
            setNewTxOpen(false);
            setEditingTransaction(null);
          }}
          state={store.state}
          selectedMonth={store.selectedMonth}
          aiKeys={store.aiKeys}
          onSubmit={handleAddTransaction}
          initialTransaction={editingTransaction}
          onUpdate={handleUpdateTransaction}
        />
      )}

      {savedMonthToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-[#2f6bff]/50 bg-[#1a1b19] px-4 py-3 text-sm text-[#f3f4f2] shadow-2xl shadow-black/60 sm:bottom-6"
        >
          <Calendar className="h-4 w-4 shrink-0 text-[#60a5fa]" />
          <span className="whitespace-nowrap font-medium">
            Salvo em {formatMonthLabel(savedMonthToast)}
          </span>
          <button
            type="button"
            onClick={() => {
              store.setSelectedMonth(savedMonthToast);
              setSavedMonthToast(null);
            }}
            className="whitespace-nowrap rounded-xl bg-[#2f6bff] px-3 py-1.5 text-xs font-bold text-[#111210] transition-colors hover:bg-[#2457d6]"
          >
            Ver mês
          </button>
          <button
            type="button"
            onClick={() => setSavedMonthToast(null)}
            aria-label="Fechar aviso"
            className="rounded-lg p-1 text-[#737a72] transition-colors hover:bg-[#222421] hover:text-[#f3f4f2]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {aiModalOpen && (
        <AiAssistantModal
          open={aiModalOpen}
          onClose={() => setAiModalOpen(false)}
          selectedMonth={store.selectedMonth}
          monthSummary={store.monthSummary}
          aiKeys={store.aiKeys}
        />
      )}

      {accountModalOpen && (
        <AccountSettingsModal
          open={accountModalOpen}
          onClose={() => setAccountModalOpen(false)}
          userName={store.state.userName}
          authUser={store.authUser}
          syncStatus={store.syncStatus}
          syncError={store.syncError}
          onSyncNow={store.syncNow}
          supabaseConfigured={store.supabaseConfigured}
          aiKeys={store.aiKeys}
          onSaveAiKeys={store.saveAiKeys}
          onSignIn={store.signIn}
          onSignUp={store.signUp}
          onSignOut={store.signOut}
          onResetDemoData={store.resetDemoData}
        />
      )}

      {importModalOpen && (
        <ImportStatementModal
          open={importModalOpen}
          onClose={() => setImportModalOpen(false)}
          state={store.state}
          onImportBatch={store.addTransactionsBatch}
        />
      )}
    </>
  );
}
