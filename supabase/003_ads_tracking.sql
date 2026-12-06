-- Run once in Supabase → SQL Editor (after 002_admin_board.sql). Adds ad attribution + Meta matching data.
-- Until this runs, orders still save (without these fields) and the server-side Purchase event has less to match on.

-- Which ad sold: set from ?utm_source=…&utm_medium=…&utm_campaign=…&utm_content=… on the ad link.
alter table public.orders add column if not exists utm_source    text;
alter table public.orders add column if not exists utm_medium    text;
alter table public.orders add column if not exists utm_campaign  text;
alter table public.orders add column if not exists utm_content   text;
alter table public.orders add column if not exists fbclid        text;
alter table public.orders add column if not exists landing_page  text;

-- Meta Conversions API matching. Only filled when the customer accepted cookies (tracking_consent = true),
-- so the "Purchase" event sent when you mark the order paid can be matched to the ad click.
alter table public.orders add column if not exists tracking_consent boolean not null default false;
alter table public.orders add column if not exists meta_fbp       text;
alter table public.orders add column if not exists meta_fbc       text;
alter table public.orders add column if not exists client_ip      text;
alter table public.orders add column if not exists client_ua      text;
alter table public.orders add column if not exists source_url     text;

-- "Which campaign / ad sold the most" in the SQL editor:
--   select utm_campaign, utm_content, count(*), sum(total_eur) from orders
--   where status <> 'ceka_uplatu' group by 1, 2 order by 4 desc;
