-- Packages (Mini pjesmica, Pjesma + video, Obiteljski paket, 2 pjesme) instead of song + add-ons.
-- Run once in Supabase → SQL Editor. Safe to run again. Until it runs, the site tags the package in
-- front of the story ("[paket:mini] ...") and reads it from there.
alter table public.orders add column if not exists package text;
