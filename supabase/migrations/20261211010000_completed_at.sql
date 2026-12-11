-- Fecha de cumplimiento, para la vista de tareas completadas
alter table public.tasks add column completed_at timestamptz;
update public.tasks set completed_at = created_at where done and completed_at is null;
