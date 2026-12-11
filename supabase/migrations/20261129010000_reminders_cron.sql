-- Ejecuta la Edge Function send-reminders cada minuto.
-- Requiere dos secretos en Vault (se crean aparte, no van en el repo):
--   project_url  -> https://<ref>.supabase.co
--   cron_secret  -> mismo valor que el secret CRON_SECRET de la función
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'send-reminders',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
