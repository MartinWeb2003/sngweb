-- Run once in Supabase → SQL Editor → New query.
-- Stores every order from the website. The site writes with the secret (service role) key from the server only,
-- so Row Level Security stays on with no public policies: nobody can read orders with the public anon key.

create table if not exists public.orders (
  id              text primary key,                 -- e.g. 'PJ-8370' (shown to customers as #PJ-8370)
  created_at      timestamptz not null default now(),
  status          text not null default 'ceka_uplatu' check (status in ('ceka_uplatu', 'placeno', 'u_izradi', 'isporuceno')),
  paid_at         timestamptz,
  started_at      timestamptz,
  delivered_at    timestamptz,
  total_eur       integer not null,
  video           boolean not null default false,
  express         boolean not null default false,
  recipient_name  text not null,
  story           text not null,
  occasion        text,
  music_style     text,
  event_date      date,
  customer_name   text,
  customer_email  text not null,
  customer_phone  text
);

alter table public.orders enable row level security;

create index if not exists orders_status_created_idx on public.orders (status, created_at desc);
