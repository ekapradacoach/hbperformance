-- Rollback de 20261228_referidos.sql. OJO: borra los embajadores y quién recomendó a cada alumno.
-- No toca pagos, perfiles ni formularios. La página sigue cobrando igual: si la columna no existe, guarda sin ese dato.
begin;
drop trigger if exists guardar_referido on public.pending_subscriptions;
drop function if exists public.guardar_referido();
drop function if exists public.embajadores_activos();
drop table if exists public.referrals;
drop table if exists public.ambassadors;
alter table public.pending_subscriptions drop constraint if exists pending_referred_by_formato;
alter table public.pending_subscriptions drop column if exists referred_by;
commit;
