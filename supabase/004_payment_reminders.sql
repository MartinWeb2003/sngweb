-- Payment reminders: ids of the scheduled Resend "please pay" e-mails for an order.
-- The site cancels them when the order is marked paid (Potvrdi uplatu or the admin board).
-- Run once in Supabase → SQL Editor. Safe to run again.
alter table public.orders add column if not exists reminder_ids text[];
