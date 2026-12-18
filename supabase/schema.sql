-- ============================================================================
-- Isabelle Finanças (PWA) — Schema SQL para Supabase (PostgreSQL + RLS)
-- Cole este script no SQL Editor do seu projeto Supabase e execute.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Função auxiliar para atualizar updated_at automaticamente
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. SINCRONIZAÇÃO INSTANTÂNEA (JSONB) — Celular <-> Computador
-- ============================================================================
create table if not exists public.user_finance_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_finance_state enable row level security;

create policy "user_finance_state_select_own"
  on public.user_finance_state for select
  using (auth.uid() = user_id);

create policy "user_finance_state_insert_own"
  on public.user_finance_state for insert
  with check (auth.uid() = user_id);

create policy "user_finance_state_update_own"
  on public.user_finance_state for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "user_finance_state_delete_own"
  on public.user_finance_state for delete
  using (auth.uid() = user_id);

drop trigger if exists trg_user_finance_state_updated_at on public.user_finance_state;
create trigger trg_user_finance_state_updated_at
  before update on public.user_finance_state
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 2. TABELAS RELACIONAIS NORMALIZADAS (Opcional / Evolução Analítica)
-- ============================================================================

-- Contas bancárias e carteira
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  institution text not null default '',
  type text not null check (type in ('checking', 'savings', 'wallet', 'investment')),
  balance_cents bigint not null default 0,
  color text not null default '#10B981',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_accounts_user_id on public.accounts (user_id);

alter table public.accounts enable row level security;

create policy "accounts_own_all"
  on public.accounts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists trg_accounts_updated_at on public.accounts;
create trigger trg_accounts_updated_at
  before update on public.accounts
  for each row execute function public.handle_updated_at();

-- Cartões de crédito
create table if not exists public.credit_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  brand text not null check (brand in ('mastercard', 'visa', 'elo', 'other')),
  limit_cents bigint not null default 0,
  closing_day smallint not null check (closing_day between 1 and 31),
  due_day smallint not null check (due_day between 1 and 31),
  color text not null default '#820AD1',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_credit_cards_user_id on public.credit_cards (user_id);

alter table public.credit_cards enable row level security;

create policy "credit_cards_own_all"
  on public.credit_cards for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists trg_credit_cards_updated_at on public.credit_cards;
create trigger trg_credit_cards_updated_at
  before update on public.credit_cards
  for each row execute function public.handle_updated_at();

-- Categorias
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  slug text not null,
  type text not null check (type in ('income', 'expense')),
  color text not null default '#64748B',
  icon text not null default 'circle',
  created_at timestamptz not null default now(),
  unique (user_id, slug, type)
);

create index if not exists idx_categories_user_id on public.categories (user_id);

alter table public.categories enable row level security;

create policy "categories_own_all"
  on public.categories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Lançamentos financeiros
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'transfer')),
  description text not null,
  amount_cents bigint not null check (amount_cents >= 0),
  date_iso date not null,
  competence_month text not null check (competence_month ~ '^\d{4}-\d{2}$'),
  category_id uuid references public.categories (id) on delete set null,
  account_id uuid references public.accounts (id) on delete set null,
  credit_card_id uuid references public.credit_cards (id) on delete set null,
  payment_method text not null check (payment_method in ('pix', 'debit', 'credit', 'cash', 'transfer')),
  paid boolean not null default true,
  installment_group_id uuid,
  installment_number smallint,
  total_installments smallint,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_month
  on public.transactions (user_id, competence_month);
create index if not exists idx_transactions_user_date
  on public.transactions (user_id, date_iso desc);
create index if not exists idx_transactions_card_month
  on public.transactions (credit_card_id, competence_month)
  where credit_card_id is not null;

alter table public.transactions enable row level security;

create policy "transactions_own_all"
  on public.transactions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Metas de orçamento por categoria e mês
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  limit_cents bigint not null check (limit_cents >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, category_id, month)
);

create index if not exists idx_budgets_user_month on public.budgets (user_id, month);

alter table public.budgets enable row level security;

create policy "budgets_own_all"
  on public.budgets for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
