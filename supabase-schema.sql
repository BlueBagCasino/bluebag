-- Blue Bag Casino Database Schema
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/xudduekkpyjgadixadma/sql

-- ── Wallets ────────────────────────────────────────────────────────────────
create table if not exists wallets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade unique not null,
  balance_inr numeric(14,2) not null default 0,
  balance_usd numeric(14,4) not null default 0,
  currency    text          not null default 'INR',
  created_at  timestamptz   not null default now(),
  updated_at  timestamptz   not null default now()
);

-- ── Bets ───────────────────────────────────────────────────────────────────
create table if not exists bets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade not null,
  game        text          not null,
  wager       numeric(14,2) not null,
  payout      numeric(14,2) not null default 0,
  status      text          not null default 'pending',  -- pending | won | lost | refunded
  created_at  timestamptz   not null default now(),
  resolved_at timestamptz
);

-- ── Deposits ───────────────────────────────────────────────────────────────
create table if not exists deposits (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users(id) on delete cascade not null,
  method       text           not null,  -- 'upi' | 'crypto'
  amount_inr   numeric(14,2),
  amount_usd   numeric(14,4),
  utr_number   text,
  tx_hash      text,
  coin         text,
  status       text           not null default 'pending',  -- pending | approved | rejected
  reference_id text           unique,
  created_at   timestamptz    not null default now()
);

-- ── Row Level Security ─────────────────────────────────────────────────────
alter table wallets  enable row level security;
alter table bets     enable row level security;
alter table deposits enable row level security;

-- Users can only see/edit their own rows
create policy "users_own_wallet"   on wallets  for all using (auth.uid() = user_id);
create policy "users_own_bets"     on bets     for all using (auth.uid() = user_id);
create policy "users_own_deposits" on deposits for all using (auth.uid() = user_id);

-- ── Auto-update updated_at ─────────────────────────────────────────────────
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger wallets_updated_at
  before update on wallets
  for each row execute procedure update_updated_at();

-- ── Markets ────────────────────────────────────────────────────────────────
create table if not exists markets (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  category         text not null,
  image_url        text not null,
  rules            text not null,
  options          jsonb not null default '[]',
  total_volume_usd numeric(14,4) not null default 0,
  total_volume_inr numeric(14,2) not null default 0,
  end_date         timestamptz not null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- RLS for Markets
alter table markets enable row level security;
-- Anyone can read markets
create policy "anyone_can_read_markets" on markets for select using (true);
-- Service role (admin API) bypasses RLS for inserts/updates.

-- Enable Realtime for markets
alter publication supabase_realtime add table markets;

create trigger markets_updated_at
  before update on markets
  for each row execute procedure update_updated_at();

-- ── Withdrawals ────────────────────────────────────────────────────────────
create table if not exists withdrawals (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users(id) on delete cascade not null,
  method       text           not null,  -- 'upi' | 'crypto'
  amount_inr   numeric(14,2),
  amount_usd   numeric(14,4),
  payment_info text           not null, -- upi id or crypto address
  status       text           not null default 'pending',  -- pending | approved | rejected
  created_at   timestamptz    not null default now(),
  updated_at   timestamptz    not null default now()
);

alter table withdrawals enable row level security;
create policy "users_own_withdrawals" on withdrawals for all using (auth.uid() = user_id);

create trigger withdrawals_updated_at
  before update on withdrawals
  for each row execute procedure update_updated_at();

-- ── Positions (User Shares) ────────────────────────────────────────────────
create table if not exists positions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users(id) on delete cascade not null,
  market_id    uuid references markets(id) on delete cascade not null,
  option_id    text not null,
  outcome      text not null, -- 'YES' or 'NO'
  shares       numeric(14,4) not null default 0,
  amount_spent numeric(14,4) not null default 0, -- the total USD value spent to acquire these shares
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique(user_id, market_id, option_id, outcome)
);

alter table positions enable row level security;
create policy "users_own_positions" on positions for select using (auth.uid() = user_id);

create trigger positions_updated_at
  before update on positions
  for each row execute procedure update_updated_at();
