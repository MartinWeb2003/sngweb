-- Optional: every two minutes Supabase asks the site to finish songs that got stuck (paid or preview).
-- Without it the check runs whenever someone is on the site, and once a day.
-- Run once in Supabase > SQL Editor. To stop it: select cron.unschedule('provjera-pjesama');
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'provjera-pjesama',
  '*/2 * * * *',
  $$ select net.http_get('https://www.mojapjesma.eu/api/pjesma/provjera', timeout_milliseconds := 60000) $$
);
