-- Prices with cents (test orders cost 0,10 €). Run once in Supabase → SQL Editor. Existing totals stay the same.
alter table public.orders alter column total_eur type numeric(10,2);
