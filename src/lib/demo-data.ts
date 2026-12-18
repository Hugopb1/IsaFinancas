import type { FinanceState } from '@/types/finance';

export const DEFAULT_MONTH = '2026-11';

export function getTodayLocalISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getTodayLocalISO().slice(0, 7);
}

export const INITIAL_DEMO_STATE: FinanceState = {
  userName: 'Marina',
  accounts: [
    {
      id: 'acc_nubank',
      name: 'Conta Nubank',
      institution: 'Nubank',
      type: 'checking',
      balanceCents: 1150040, // R$ 11.500,40
      color: '#820AD1',
    },
    {
      id: 'acc_itau',
      name: 'Itaú Corrente',
      institution: 'Itaú',
      type: 'checking',
      balanceCents: 648650, // R$ 6.486,50
      color: '#EC7000',
    },
    {
      id: 'acc_carteira',
      name: 'Carteira',
      institution: 'Dinheiro',
      type: 'wallet',
      balanceCents: 44000, // R$ 440,00
      color: '#10B981',
    },
  ],
  creditCards: [
    {
      id: 'card_nubank',
      name: 'Nubank Roxinho',
      brand: 'mastercard',
      limitCents: 1200000, // R$ 12.000,00
      closingDay: 25,
      dueDay: 2,
      color: '#820AD1',
    },
    {
      id: 'card_itau',
      name: 'Itaú Click',
      brand: 'visa',
      limitCents: 750000, // R$ 7.500,00
      closingDay: 18,
      dueDay: 25,
      color: '#EC7000',
    },
  ],
  categories: [
    // Receitas
    {
      id: 'cat_salario',
      name: 'Salário',
      slug: 'salario',
      type: 'income',
      color: '#10B981',
      icon: 'briefcase',
    },
    {
      id: 'cat_freelance',
      name: 'Freelance',
      slug: 'freelance',
      type: 'income',
      color: '#0EA5E9',
      icon: 'laptop',
    },
    {
      id: 'cat_rendimentos',
      name: 'Rendimentos',
      slug: 'rendimentos',
      type: 'income',
      color: '#14B8A6',
      icon: 'trending-up',
    },
    // Despesas
    {
      id: 'cat_alimentacao',
      name: 'Alimentação',
      slug: 'alimentacao',
      type: 'expense',
      color: '#F59E0B',
      icon: 'utensils',
    },
    {
      id: 'cat_moradia',
      name: 'Moradia',
      slug: 'moradia',
      type: 'expense',
      color: '#6366F1',
      icon: 'home',
    },
    {
      id: 'cat_transporte',
      name: 'Transporte',
      slug: 'transporte',
      type: 'expense',
      color: '#3B82F6',
      icon: 'car',
    },
    {
      id: 'cat_lazer',
      name: 'Lazer',
      slug: 'lazer',
      type: 'expense',
      color: '#EC4899',
      icon: 'sparkles',
    },
    {
      id: 'cat_saude',
      name: 'Saúde',
      slug: 'saude',
      type: 'expense',
      color: '#EF4444',
      icon: 'heart-pulse',
    },
    {
      id: 'cat_assinaturas',
      name: 'Assinaturas',
      slug: 'assinaturas',
      type: 'expense',
      color: '#8B5CF6',
      icon: 'repeat',
    },
    {
      id: 'cat_outros',
      name: 'Outros',
      slug: 'outros',
      type: 'expense',
      color: '#64748B',
      icon: 'circle-ellipsis',
    },
  ],
  transactions: [
    // Receitas de Novembro 2026 (Total = R$ 12.400,00)
    {
      id: 'tx_demo_01',
      type: 'income',
      description: 'Salário Mensal',
      amountCents: 890000,
      dateISO: '2026-11-05',
      competenceMonth: '2026-11',
      categoryId: 'cat_salario',
      accountId: 'acc_itau',
      paymentMethod: 'transfer',
      paid: true,
      createdAt: '2026-11-05T09:00:00.000Z',
    },
    {
      id: 'tx_demo_02',
      type: 'income',
      description: 'Projeto Freelance Design System',
      amountCents: 285000,
      dateISO: '2026-11-12',
      competenceMonth: '2026-11',
      categoryId: 'cat_freelance',
      accountId: 'acc_nubank',
      paymentMethod: 'pix',
      paid: true,
      createdAt: '2026-11-12T14:30:00.000Z',
    },
    {
      id: 'tx_demo_03',
      type: 'income',
      description: 'Rendimentos Caixinha Nubank',
      amountCents: 65000,
      dateISO: '2026-11-15',
      competenceMonth: '2026-11',
      categoryId: 'cat_rendimentos',
      accountId: 'acc_nubank',
      paymentMethod: 'transfer',
      paid: true,
      createdAt: '2026-11-15T08:00:00.000Z',
    },

    // Despesas de Moradia
    {
      id: 'tx_demo_04',
      type: 'expense',
      description: 'Aluguel + Condomínio',
      amountCents: 285000,
      dateISO: '2026-11-06',
      competenceMonth: '2026-11',
      categoryId: 'cat_moradia',
      accountId: 'acc_itau',
      paymentMethod: 'pix',
      paid: true,
      createdAt: '2026-11-06T10:15:00.000Z',
    },
    {
      id: 'tx_demo_05',
      type: 'expense',
      description: 'Energia Elétrica & Internet Fibra',
      amountCents: 31850,
      dateISO: '2026-11-10',
      competenceMonth: '2026-11',
      categoryId: 'cat_moradia',
      accountId: 'acc_nubank',
      paymentMethod: 'pix',
      paid: true,
      createdAt: '2026-11-10T11:20:00.000Z',
    },

    // Despesas de Alimentação
    {
      id: 'tx_demo_06',
      type: 'expense',
      description: 'Supermercado Pão de Açúcar',
      amountCents: 84290,
      dateISO: '2026-11-04',
      competenceMonth: '2026-11',
      categoryId: 'cat_alimentacao',
      creditCardId: 'card_nubank',
      paymentMethod: 'credit',
      paid: false,
      createdAt: '2026-11-04T18:40:00.000Z',
    },
    {
      id: 'tx_demo_07',
      type: 'expense',
      description: 'iFood & Almoços da Semana',
      amountCents: 46800,
      dateISO: '2026-11-11',
      competenceMonth: '2026-11',
      categoryId: 'cat_alimentacao',
      creditCardId: 'card_nubank',
      paymentMethod: 'credit',
      paid: false,
      createdAt: '2026-11-11T13:10:00.000Z',
    },
    {
      id: 'tx_demo_08',
      type: 'expense',
      description: 'Padaria & Café',
      amountCents: 9450,
      dateISO: '2026-11-14',
      competenceMonth: '2026-11',
      categoryId: 'cat_alimentacao',
      accountId: 'acc_carteira',
      paymentMethod: 'cash',
      paid: true,
      createdAt: '2026-11-14T08:45:00.000Z',
    },

    // Despesas de Transporte
    {
      id: 'tx_demo_09',
      type: 'expense',
      description: 'Uber & 99 Pop',
      amountCents: 24500,
      dateISO: '2026-11-09',
      competenceMonth: '2026-11',
      categoryId: 'cat_transporte',
      creditCardId: 'card_itau',
      paymentMethod: 'credit',
      paid: false,
      createdAt: '2026-11-09T21:15:00.000Z',
    },
    {
      id: 'tx_demo_10',
      type: 'expense',
      description: 'Combustível Posto Shell',
      amountCents: 29000,
      dateISO: '2026-11-16',
      competenceMonth: '2026-11',
      categoryId: 'cat_transporte',
      accountId: 'acc_nubank',
      paymentMethod: 'debit',
      paid: true,
      createdAt: '2026-11-16T17:30:00.000Z',
    },

    // Despesas de Saúde
    {
      id: 'tx_demo_11',
      type: 'expense',
      description: 'Academia Smart Fit',
      amountCents: 13990,
      dateISO: '2026-11-02',
      competenceMonth: '2026-11',
      categoryId: 'cat_saude',
      creditCardId: 'card_nubank',
      paymentMethod: 'credit',
      paid: false,
      createdAt: '2026-11-02T07:00:00.000Z',
    },
    {
      id: 'tx_demo_12',
      type: 'expense',
      description: 'Farmácia Drogasil',
      amountCents: 18640,
      dateISO: '2026-11-13',
      competenceMonth: '2026-11',
      categoryId: 'cat_saude',
      accountId: 'acc_nubank',
      paymentMethod: 'pix',
      paid: true,
      createdAt: '2026-11-13T16:20:00.000Z',
    },

    // Assinaturas
    {
      id: 'tx_demo_13',
      type: 'expense',
      description: 'Spotify Duo + iCloud + Netflix',
      amountCents: 11270,
      dateISO: '2026-11-08',
      competenceMonth: '2026-11',
      categoryId: 'cat_assinaturas',
      creditCardId: 'card_itau',
      paymentMethod: 'credit',
      paid: false,
      createdAt: '2026-11-08T06:00:00.000Z',
    },

    // Lazer
    {
      id: 'tx_demo_14',
      type: 'expense',
      description: 'Jantar & Cinema no Shopping',
      amountCents: 34200,
      dateISO: '2026-11-15',
      competenceMonth: '2026-11',
      categoryId: 'cat_lazer',
      creditCardId: 'card_nubank',
      paymentMethod: 'credit',
      paid: false,
      createdAt: '2026-11-15T22:00:00.000Z',
    },

    // Outros (compra parcelada 2/4 no Itaú Click)
    {
      id: 'tx_demo_15',
      type: 'expense',
      description: 'Fone Bluetooth Sony (Parcela)',
      amountCents: 29900,
      dateISO: '2026-11-10',
      competenceMonth: '2026-11',
      categoryId: 'cat_outros',
      creditCardId: 'card_itau',
      paymentMethod: 'credit',
      paid: false,
      installmentGroupId: 'grp_demo_fone',
      installmentNumber: 2,
      totalInstallments: 4,
      createdAt: '2026-10-10T15:00:00.000Z',
    },
  ],
  budgets: [
    {
      id: 'bud_alimentacao_2026_11',
      categoryId: 'cat_alimentacao',
      month: '2026-11',
      limitCents: 160000, // R$ 1.600,00
    },
    {
      id: 'bud_moradia_2026_11',
      categoryId: 'cat_moradia',
      month: '2026-11',
      limitCents: 330000, // R$ 3.300,00
    },
    {
      id: 'bud_transporte_2026_11',
      categoryId: 'cat_transporte',
      month: '2026-11',
      limitCents: 70000, // R$ 700,00
    },
    {
      id: 'bud_lazer_2026_11',
      categoryId: 'cat_lazer',
      month: '2026-11',
      limitCents: 60000, // R$ 600,00
    },
    {
      id: 'bud_saude_2026_11',
      categoryId: 'cat_saude',
      month: '2026-11',
      limitCents: 45000, // R$ 450,00
    },
    {
      id: 'bud_assinaturas_2026_11',
      categoryId: 'cat_assinaturas',
      month: '2026-11',
      limitCents: 15000, // R$ 150,00
    },
  ],
};

export function createFreshUserState(userName: string): FinanceState {
  return {
    userName: userName.trim() || 'Você',
    accounts: [],
    creditCards: [],
    categories: INITIAL_DEMO_STATE.categories,
    transactions: [],
    budgets: [],
  };
}
