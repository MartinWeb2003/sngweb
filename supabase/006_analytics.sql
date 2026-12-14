-- Site analytics: page views and a few actions (form seen, form started, package picked, order, paid).
-- Cookieless: no IP address is stored. "visitor" is a hash of IP + browser + a secret that changes every day,
-- so the same person can be counted within one day but never followed across days.
-- Run once in Supabase → SQL Editor. Safe to run again.
create table if not exists public.events (
  id bigserial primary key,
  at timestamptz not null default now(),
  name text not null,
  path text,
  visitor text,
  entry boolean not null default false,
  source text,
  campaign text,
  device text,
  country text,
  props jsonb
);
create index if not exists events_at_idx on public.events (at);
-- Only the server (service key) reads and writes; no public access.
alter table public.events enable row level security;
