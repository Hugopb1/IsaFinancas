'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type {
  Account,
  AIUserKeys,
  CreditCard,
  FinanceState,
  Transaction,
} from '@/types/finance';
import {
  computeMonthSummary,
  createTransactionsFromInput,
  getCardInvoiceMonth,
  type CreateTransactionInput,
} from '@/lib/finance-utils';
import {
  createFreshUserState,
  DEFAULT_MONTH,
  getCurrentMonthKey,
} from '@/lib/demo-data';
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';

const STORAGE_STATE_KEY = 'isabelle_financas_state_v2';
const STORAGE_AI_KEYS = 'isabelle_financas_ai_keys_v1';
const STORAGE_HIDE_BALANCES = 'isabelle_financas_hide_balances_v1';

function getUserStateStorageKey(userId?: string | null): string {
  return userId ? `${STORAGE_STATE_KEY}_${userId}` : STORAGE_STATE_KEY;
}

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

function generateLocalId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function applyAccountDelta(
  accounts: Account[],
  tx: Pick<Transaction, 'type' | 'amountCents' | 'accountId' | 'paymentMethod'>,
  direction: 1 | -1
): Account[] {
  if (!tx.accountId || tx.paymentMethod === 'credit') return accounts;
  const sign = tx.type === 'income' ? 1 : tx.type === 'expense' ? -1 : 0;
  if (sign === 0) return accounts;

  const delta = sign * tx.amountCents * direction;
  return accounts.map((acc) =>
    acc.id === tx.accountId
      ? { ...acc, balanceCents: acc.balanceCents + delta }
      : acc
  );
}

export function useFinanceStore() {
  const [state, setState] = useState<FinanceState>(() => createFreshUserState('Você'));
  const [hydrated, setHydrated] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>(DEFAULT_MONTH);
  const [hideBalances, setHideBalances] = useState<boolean>(false);
  const [aiKeys, setAiKeys] = useState<AIUserKeys>({});
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);

  const supabaseConfigured = isSupabaseConfigured();
  const skipNextCloudSyncRef = useRef(false);
  const pendingCloudWriteRef = useRef(false);
  const cloudLoadedForUserIdRef = useRef<string | null>(null);
  const writeSequenceRef = useRef(0);

  const formatSyncError = useCallback((err: { code?: string; message?: string } | null): string => {
    if (!err) return 'Erro desconhecido ao sincronizar.';
    const detail = [err.code, err.message].filter(Boolean).join(' — ');
    if (err.code === '42P01' || err.code === 'PGRST205') {
      return `Tabela user_finance_state ainda não visível na API do Supabase (${detail}). Rode "NOTIFY pgrst, 'reload schema';" no SQL Editor.`;
    }
    return detail || 'Erro ao sincronizar com o Supabase.';
  }, []);

  // Hidratação inicial do localStorage
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setSelectedMonth(getCurrentMonthKey());
      try {
        const rawState = localStorage.getItem(STORAGE_STATE_KEY);
        if (rawState) {
          const parsed = JSON.parse(rawState) as FinanceState;
          if (parsed && Array.isArray(parsed.accounts) && Array.isArray(parsed.transactions)) {
            setState(parsed);
          }
        }

        const rawKeys = localStorage.getItem(STORAGE_AI_KEYS);
        if (rawKeys) {
          setAiKeys(JSON.parse(rawKeys) as AIUserKeys);
        }

        const rawHide = localStorage.getItem(STORAGE_HIDE_BALANCES);
        if (rawHide === 'true') {
          setHideBalances(true);
        }
      } catch {
        // Ignora erros de leitura do localStorage
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persiste estado no localStorage imediatamente após hidratação (isolado por usuário)
  useEffect(() => {
    if (!hydrated) return;
    try {
      const storageKey = getUserStateStorageKey(authUser?.id);
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Ignora quota exceeded
    }
  }, [state, hydrated, authUser?.id]);

  // Carrega sessão e dados do Supabase quando configurado
  useEffect(() => {
    if (!hydrated || !supabaseConfigured) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;

    const loadCloudState = async (user: User) => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const { data, error } = await supabase
          .from('user_finance_state')
          .select('state')
          .eq('user_id', user.id)
          .maybeSingle();

        if (!active) return;
        if (error) {
          setSyncStatus('error');
          setSyncError(formatSyncError(error));
          return;
        }

        if (data?.state) {
          cloudLoadedForUserIdRef.current = user.id;
          skipNextCloudSyncRef.current = true;
          setState(data.state as FinanceState);
          setSyncStatus('synced');
          setSyncError(null);
        } else {
          // Primeira vez do usuário: cria um espaço financeiro limpo e isolado para este login
          const displayName =
            (typeof user.user_metadata?.full_name === 'string' &&
              user.user_metadata.full_name.trim()) ||
            user.email?.split('@')[0] ||
            'Usuário';
          const freshState = createFreshUserState(displayName);
          cloudLoadedForUserIdRef.current = user.id;
          skipNextCloudSyncRef.current = true;
          setState(freshState);

          const { error: upsertErr } = await supabase
            .from('user_finance_state')
            .upsert(
              {
                user_id: user.id,
                state: freshState,
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'user_id' }
            );
          if (active) {
            if (upsertErr) {
              setSyncStatus('error');
              setSyncError(formatSyncError(upsertErr));
            } else {
              setSyncStatus('synced');
              setSyncError(null);
            }
          }
        }
      } catch {
        if (active) {
          setSyncStatus('error');
          setSyncError('Falha de conexão com o Supabase.');
        }
      }
    };

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const user = data.user ?? null;
      setAuthUser(user);
      if (user) {
        if (cloudLoadedForUserIdRef.current !== user.id) {
          void loadCloudState(user);
        }
      } else {
        cloudLoadedForUserIdRef.current = null;
        setSyncStatus('local');
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'TOKEN_REFRESHED') return;
      const user = session?.user ?? null;
      setAuthUser(user);
      if (user) {
        if (cloudLoadedForUserIdRef.current !== user.id) {
          void loadCloudState(user);
        }
      } else {
        cloudLoadedForUserIdRef.current = null;
        setSyncStatus('local');
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [hydrated, supabaseConfigured, formatSyncError]);

  // Sincronização imediata com Supabase quando logado (somente após carregar a nuvem)
  useEffect(() => {
    if (!hydrated || !supabaseConfigured || !authUser) return;
    if (cloudLoadedForUserIdRef.current !== authUser.id) return;

    if (skipNextCloudSyncRef.current) {
      skipNextCloudSyncRef.current = false;
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const currentWriteId = ++writeSequenceRef.current;
    pendingCloudWriteRef.current = true;

    const persistToCloud = async () => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const { error } = await supabase
          .from('user_finance_state')
          .upsert(
            {
              user_id: authUser.id,
              state,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          );
        if (writeSequenceRef.current !== currentWriteId) return;
        if (error) {
          setSyncStatus('error');
          setSyncError(formatSyncError(error));
        } else {
          setSyncStatus('synced');
          setSyncError(null);
        }
      } catch {
        if (writeSequenceRef.current !== currentWriteId) return;
        setSyncStatus('error');
        setSyncError('Falha de conexão com o Supabase.');
      } finally {
        if (writeSequenceRef.current === currentWriteId) {
          pendingCloudWriteRef.current = false;
        }
      }
    };

    void persistToCloud();
  }, [state, hydrated, supabaseConfigured, authUser, formatSyncError]);

  const syncNow = useCallback(async () => {
    if (!supabaseConfigured || !authUser) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const { data, error } = await supabase
        .from('user_finance_state')
        .select('state')
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (error) {
        setSyncStatus('error');
        setSyncError(formatSyncError(error));
        return;
      }

      if (data?.state) {
        skipNextCloudSyncRef.current = true;
        setState(data.state as FinanceState);
      }
      setSyncStatus('synced');
      setSyncError(null);
    } catch {
      setSyncStatus('error');
      setSyncError('Falha de conexão com o Supabase.');
    }
  }, [supabaseConfigured, authUser, formatSyncError]);

  // Recarrega automaticamente da nuvem ao voltar para a aba/janela (Celular <-> Computador)
  useEffect(() => {
    if (!hydrated || !supabaseConfigured || !authUser) return;

    const handleResume = () => {
      if (document.visibilityState === 'visible' && !pendingCloudWriteRef.current) {
        void syncNow();
      }
    };

    window.addEventListener('focus', handleResume);
    document.addEventListener('visibilitychange', handleResume);
    return () => {
      window.removeEventListener('focus', handleResume);
      document.removeEventListener('visibilitychange', handleResume);
    };
  }, [hydrated, supabaseConfigured, authUser, syncNow]);

  const monthSummary = useMemo(
    () => computeMonthSummary(state, selectedMonth),
    [state, selectedMonth]
  );

  const toggleHideBalances = useCallback(() => {
    setHideBalances((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_HIDE_BALANCES, String(next));
      } catch {
        // Ignora
      }
      return next;
    });
  }, []);

  const saveAiKeys = useCallback((keys: AIUserKeys) => {
    const cleaned: AIUserKeys = {
      geminiKey: keys.geminiKey?.trim() || undefined,
      groqKey: keys.groqKey?.trim() || undefined,
      openrouterKey: keys.openrouterKey?.trim() || undefined,
    };
    setAiKeys(cleaned);
    try {
      localStorage.setItem(STORAGE_AI_KEYS, JSON.stringify(cleaned));
    } catch {
      // Ignora
    }
  }, []);

  const addTransaction = useCallback((input: CreateTransactionInput) => {
    setState((prev) => {
      const created = createTransactionsFromInput(input, prev.creditCards);
      let nextAccounts = prev.accounts;
      for (const tx of created) {
        if (tx.paid) {
          nextAccounts = applyAccountDelta(nextAccounts, tx, 1);
        }
      }
      return {
        ...prev,
        accounts: nextAccounts,
        transactions: [...created, ...prev.transactions],
      };
    });
  }, []);

  const addTransactionsBatch = useCallback((inputs: CreateTransactionInput[]) => {
    if (inputs.length === 0) return;
    setState((prev) => {
      const allCreated: Transaction[] = [];
      let nextAccounts = prev.accounts;
      for (const input of inputs) {
        const created = createTransactionsFromInput(input, prev.creditCards);
        for (const tx of created) {
          allCreated.push(tx);
          if (tx.paid) {
            nextAccounts = applyAccountDelta(nextAccounts, tx, 1);
          }
        }
      }
      return {
        ...prev,
        accounts: nextAccounts,
        transactions: [...allCreated, ...prev.transactions],
      };
    });
  }, []);

  const updateTransaction = useCallback(
    (transactionId: string, input: CreateTransactionInput) => {
      setState((prev) => {
        const oldTx = prev.transactions.find((t) => t.id === transactionId);
        if (!oldTx) return prev;

        let nextAccounts = oldTx.paid
          ? applyAccountDelta(prev.accounts, oldTx, -1)
          : prev.accounts;

        const isCredit = input.paymentMethod === 'credit' && input.type === 'expense';
        const card =
          isCredit && input.creditCardId
            ? prev.creditCards.find((c) => c.id === input.creditCardId)
            : undefined;

        const competenceMonth =
          input.competenceMonthOverride ||
          (card
            ? getCardInvoiceMonth(input.dateISO, card.closingDay)
            : input.dateISO.slice(0, 7));

        const oldSplitsById = new Map((oldTx.splits ?? []).map((s) => [s.id, s]));
        const cleanedSplits = (input.splits ?? [])
          .map((s) => {
            const existing = s.id ? oldSplitsById.get(s.id) : undefined;
            return {
              id: existing?.id ?? generateLocalId('spl'),
              personName: s.personName.trim(),
              amountCents: Math.round(s.amountCents),
              paid:
                s.paid !== undefined
                  ? Boolean(s.paid)
                  : (existing?.paid ?? false),
            };
          })
          .filter((s) => s.personName.length > 0 && s.amountCents > 0);

        const updatedTx: Transaction = {
          ...oldTx,
          id: oldTx.id,
          createdAt: oldTx.createdAt,
          type: input.type,
          description: input.description.trim(),
          amountCents: Math.round(input.amountCents),
          dateISO: input.dateISO,
          competenceMonth,
          categoryId: input.categoryId,
          paymentMethod: input.paymentMethod,
          accountId: isCredit ? undefined : input.accountId || undefined,
          creditCardId: isCredit ? input.creditCardId || undefined : undefined,
          paid: input.paid ?? (isCredit ? false : oldTx.paid),
          splits: cleanedSplits.length > 0 ? cleanedSplits : undefined,
          notes:
            input.notes !== undefined
              ? input.notes.trim() || undefined
              : oldTx.notes,
        };

        if (updatedTx.paid) {
          nextAccounts = applyAccountDelta(nextAccounts, updatedTx, 1);
        }

        return {
          ...prev,
          accounts: nextAccounts,
          transactions: prev.transactions.map((t) =>
            t.id === transactionId ? updatedTx : t
          ),
        };
      });
    },
    []
  );

  const togglePaid = useCallback((transactionId: string) => {
    setState((prev) => {
      const target = prev.transactions.find((t) => t.id === transactionId);
      if (!target) return prev;

      const nextPaid = !target.paid;
      const nextAccounts = applyAccountDelta(
        prev.accounts,
        target,
        nextPaid ? 1 : -1
      );

      return {
        ...prev,
        accounts: nextAccounts,
        transactions: prev.transactions.map((t) =>
          t.id === transactionId ? { ...t, paid: nextPaid } : t
        ),
      };
    });
  }, []);

  const deleteTransaction = useCallback((transactionId: string) => {
    setState((prev) => {
      const target = prev.transactions.find((t) => t.id === transactionId);
      if (!target) return prev;

      const nextAccounts = target.paid
        ? applyAccountDelta(prev.accounts, target, -1)
        : prev.accounts;

      return {
        ...prev,
        accounts: nextAccounts,
        transactions: prev.transactions.filter((t) => t.id !== transactionId),
      };
    });
  }, []);

  const toggleSplitPaid = useCallback((transactionId: string, splitId: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((tx) => {
        if (tx.id !== transactionId || !tx.splits?.length) return tx;
        return {
          ...tx,
          splits: tx.splits.map((split) =>
            split.id === splitId ? { ...split, paid: !split.paid } : split
          ),
        };
      }),
    }));
  }, []);

  const markPersonSplitsPaid = useCallback(
    (personName: string, month?: string) => {
      const normalizedTarget = personName.trim().toLowerCase();
      if (!normalizedTarget) return;

      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((tx) => {
          if (!tx.splits?.length) return tx;
          if (month && tx.competenceMonth !== month) return tx;

          const hasMatch = tx.splits.some(
            (split) =>
              !split.paid &&
              split.personName.trim().toLowerCase() === normalizedTarget
          );
          if (!hasMatch) return tx;

          return {
            ...tx,
            splits: tx.splits.map((split) =>
              split.personName.trim().toLowerCase() === normalizedTarget
                ? { ...split, paid: true }
                : split
            ),
          };
        }),
      }));
    },
    []
  );

  const addAccount = useCallback((input: Omit<Account, 'id'>) => {
    const newAccount: Account = {
      ...input,
      id: generateLocalId('acc'),
    };
    setState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, newAccount],
    }));
  }, []);

  const addCreditCard = useCallback((input: Omit<CreditCard, 'id'>) => {
    const newCard: CreditCard = {
      ...input,
      id: generateLocalId('card'),
    };
    setState((prev) => ({
      ...prev,
      creditCards: [...prev.creditCards, newCard],
    }));
  }, []);

  const updateBudget = useCallback(
    (categoryId: string, month: string, limitCents: number) => {
      setState((prev) => {
        const existingIndex = prev.budgets.findIndex(
          (b) => b.categoryId === categoryId && b.month === month
        );

        if (limitCents <= 0) {
          return {
            ...prev,
            budgets: prev.budgets.filter(
              (b) => !(b.categoryId === categoryId && b.month === month)
            ),
          };
        }

        if (existingIndex >= 0) {
          const nextBudgets = [...prev.budgets];
          nextBudgets[existingIndex] = {
            ...nextBudgets[existingIndex],
            limitCents: Math.round(limitCents),
          };
          return { ...prev, budgets: nextBudgets };
        }

        return {
          ...prev,
          budgets: [
            ...prev.budgets,
            {
              id: generateLocalId('bdg'),
              categoryId,
              month,
              limitCents: Math.round(limitCents),
            },
          ],
        };
      });
    },
    []
  );

  const resetDemoData = useCallback(() => {
    setState((prev) => createFreshUserState(prev.userName || 'Você'));
    setSelectedMonth(getCurrentMonthKey());
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        return { error: 'Supabase não está configurado neste ambiente.' };
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      return {};
    },
    []
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      fullName?: string
    ): Promise<{ error?: string }> => {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        return { error: 'Supabase não está configurado neste ambiente.' };
      }
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: fullName
          ? { data: { full_name: fullName.trim() } }
          : undefined,
      });
      if (error) return { error: error.message };
      if (fullName?.trim()) {
        setState((prev) => ({ ...prev, userName: fullName.trim() }));
      }
      return {};
    },
    []
  );

  const signOut = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    cloudLoadedForUserIdRef.current = null;
    setAuthUser(null);
    setSyncStatus('local');
    setState(createFreshUserState('Você'));
  }, []);

  return {
    state,
    hydrated,
    selectedMonth,
    setSelectedMonth,
    monthSummary,
    hideBalances,
    toggleHideBalances,
    aiKeys,
    saveAiKeys,
    authUser,
    syncStatus,
    syncError,
    syncNow,
    supabaseConfigured,
    addTransaction,
    addTransactionsBatch,
    updateTransaction,
    togglePaid,
    deleteTransaction,
    toggleSplitPaid,
    markPersonSplitsPaid,
    addAccount,
    addCreditCard,
    updateBudget,
    resetDemoData,
    signIn,
    signUp,
    signOut,
  };
}
