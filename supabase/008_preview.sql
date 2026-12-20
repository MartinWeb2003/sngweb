-- "Poslušaj prije plaćanja": the free ~60 s preview we send before the customer pays.
-- Run once in Supabase → SQL Editor. Safe to run again. Also includes 007 (package column) in case it never ran.

alter table public.orders add column if not exists package text;

-- How the order came in: 'preview' (wants to hear a preview first) or 'pay' (paid straight away).
alter table public.orders add column if not exists flow text;
-- Link to the preview file (Supabase Storage or any https link) and when it was sent to the customer.
alter table public.orders add column if not exists preview_url text;
alter table public.orders add column if not exists preview_sent_at timestamptz;

-- Public bucket for preview files uploaded from /admin. Files get unguessable names.
insert into storage.buckets (id, name, public)
values ('pregledi', 'pregledi', true)
on conflict (id) do nothing;

-- Automatic songs (Claude lyrics + Runware ACE-Step): lyrics, generation tasks and their state, as JSON.
alter table public.orders add column if not exists gen jsonb;
-- The finished full song (generated after payment by extending the preview) and when it was e-mailed.
alter table public.orders add column if not exists song_url text;
alter table public.orders add column if not exists song_sent_at timestamptz;

-- Public bucket for finished songs. Files get long random names and are only linked in the buyer's e-mail.
insert into storage.buckets (id, name, public)
values ('pjesme', 'pjesme', true)
on conflict (id) do nothing;
