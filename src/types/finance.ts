export type TransactionType = 'income' | 'expense' | 'transfer';

export type PaymentMethod = 'pix' | 'debit' | 'credit' | 'cash' | 'transfer';

export type AIProviderId = 'gemini' | 'groq' | 'openrouter' | 'local';

export interface Account {
  id: string;
  name: string;
  institution: string;
  type: 'checking' | 'savings' | 'wallet' | 'investment';
  balanceCents: number;
  color: string;
}

export interface CreditCard {
  id: string;
  name: string;
  brand: 'mastercard' | 'visa' | 'elo' | 'other';
  limitCents: number;
  closingDay: number;
  dueDay: number;
  color: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  type: 'income' | 'expense';
  color: string;
  icon: string;
}

export interface TransactionSplit {
  id: string;
  personName: string;
  amountCents: number;
  paid: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  amountCents: number;
  dateISO: string; // YYYY-MM-DD
  competenceMonth: string; // YYYY-MM (for credit cards, reflects invoice month)
  categoryId: string;
  accountId?: string;
  creditCardId?: string;
  paymentMethod: PaymentMethod;
  paid: boolean;
  installmentGroupId?: string;
  installmentNumber?: number;
  totalInstallments?: number;
  splits?: TransactionSplit[];
  notes?: string;
  createdAt: string;
}

export interface BudgetGoal {
  id: string;
  categoryId: string;
  month: string; // YYYY-MM
  limitCents: number;
}

export interface FinanceState {
  userName: string;
  accounts: Account[];
  creditCards: CreditCard[];
  categories: Category[];
  transactions: Transaction[];
  budgets: BudgetGoal[];
}

export interface ParsedTransactionData {
  type: 'income' | 'expense';
  description: string;
  amountCents: number;
  categorySlug: string;
  paymentMethod: PaymentMethod;
  installments: number;
  dateISO: string;
  confidence: number;
}

export interface FinancialAnalysisData {
  headline: string;
  healthScore: number; // 0 to 100
  highlights: string[];
  warnings: string[];
  recommendations: string[];
}

export interface AIRouteResponse<T> {
  data: T;
  providerUsed: AIProviderId;
  fallbackUsed: boolean;
  attempts: Array<{ provider: AIProviderId; ok: boolean; reason?: string }>;
}

export interface AIUserKeys {
  geminiKey?: string;
  groqKey?: string;
  openrouterKey?: string;
}
