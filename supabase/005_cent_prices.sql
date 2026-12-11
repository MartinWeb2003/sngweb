-- Prices with cents (already run in production, 2026-12). total_eur is numeric(10,2); whole-euro prices are unaffected.
alter table public.orders alter column total_eur type numeric(10,2);
