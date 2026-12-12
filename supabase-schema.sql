-- Run this in your Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.inquiries (
  id text primary key,
  type text not null check (type in ('service', 'internship', 'partner')),
  name text not null,
  phone text not null,
  email text not null,
  selection text default '',
  domain text default '',
  notes text default '',
  referral_code text default '',
  referred_by text default '',
  deal_amount numeric default 0,
  commission_amount numeric default 0,
  status text default 'New',
  created_at timestamptz default now()
);

create index if not exists idx_inquiries_referral_code on public.inquiries (referral_code);
create index if not exists idx_inquiries_referred_by on public.inquiries (referred_by);

-- If using the publishable key in .env for quick testing, disable RLS (or switch to service_role key in .env for production)
alter table public.inquiries disable row level security;
