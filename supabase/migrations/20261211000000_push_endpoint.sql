-- Evita suscripciones duplicadas del mismo dispositivo
alter table public.push_subscriptions
  add column endpoint text generated always as (subscription->>'endpoint') stored;
create unique index push_subscriptions_user_endpoint_idx
  on public.push_subscriptions (user_id, endpoint);
