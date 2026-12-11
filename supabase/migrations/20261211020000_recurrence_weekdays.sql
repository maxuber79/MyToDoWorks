-- Nuevas repeticiones: lunes a viernes y días personalizados
alter table public.tasks drop constraint if exists tasks_recurrence_check;
alter table public.tasks
  add constraint tasks_recurrence_check
  check (recurrence in ('none', 'daily', 'weekly', 'yearly', 'weekdays', 'custom'));

-- Días de la semana para 'custom' (0 = domingo ... 6 = sábado)
alter table public.tasks add column recur_days smallint[] not null default '{}';
