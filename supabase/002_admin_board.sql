-- Run once in Supabase → SQL Editor (after orders.sql). Adds the admin board statuses.
-- Board columns: ceka_uplatu → placeno → u_izradi → isporuceno

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders
  add constraint orders_status_check
  check (status in ('ceka_uplatu', 'placeno', 'u_izradi', 'isporuceno'));

alter table public.orders add column if not exists started_at   timestamptz;  -- moved to "U izradi"
alter table public.orders add column if not exists delivered_at timestamptz;  -- moved to "Isporučeno"
