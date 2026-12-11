-- Tareas personales con recurrencia y recordatorios
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  notes text,
  due_at timestamptz not null,
  recurrence text not null default 'none' check (recurrence in ('none','daily','weekly','yearly')),
  priority smallint not null default 2 check (priority between 1 and 3),
  done boolean not null default false,
  remind_before_min integer[] not null default '{60}',
  last_notified_at timestamptz,
  created_at timestamptz not null default now()
);

create index tasks_user_due_idx on public.tasks (user_id, due_at);

alter table public.tasks enable row level security;

create policy "own tasks select" on public.tasks for select using (user_id = auth.uid());
create policy "own tasks insert" on public.tasks for insert with check (user_id = auth.uid());
create policy "own tasks update" on public.tasks for update using (user_id = auth.uid());
create policy "own tasks delete" on public.tasks for delete using (user_id = auth.uid());

-- Dispositivos para notificaciones push (fase 4)
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subscription jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
create policy "own subs all" on public.push_subscriptions for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
