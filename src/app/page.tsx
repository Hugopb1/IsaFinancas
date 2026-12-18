'use client';

import { useState } from 'react';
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
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const pendingCount = store.state.transactions.filter(
    (tx) => tx.competenceMonth === store.selectedMonth && !tx.paid
  ).length;

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenNewTransaction={() => setNewTxOpen(true)}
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
            onNavigate={setActiveTab}
            onOpenAiAssistant={() => setAiModalOpen(true)}
            onOpenNewTransaction={() => setNewTxOpen(true)}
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
            onOpenNewTransaction={() => setNewTxOpen(true)}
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
            onOpenNewTransaction={() => setNewTxOpen(true)}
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
          onClose={() => setNewTxOpen(false)}
          state={store.state}
          selectedMonth={store.selectedMonth}
          aiKeys={store.aiKeys}
          onSubmit={store.addTransaction}
        />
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
