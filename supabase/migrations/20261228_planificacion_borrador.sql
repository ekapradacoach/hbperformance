-- ============================================================================
-- Planificación en borrador hasta que se publica — 2026-12-28
-- Correr A MANO en el SQL Editor de Supabase, en una sola ejecución. Idempotente.
-- Rollback: 20261228_planificacion_borrador_ROLLBACK.sql
-- ----------------------------------------------------------------------------
-- · Columna NUEVA planning_days.published. Todo lo que ya está cargado queda PUBLICADO (nadie pierde nada).
--   El admin crea los días nuevos con published = false; se ven recién al tocar "Publicar".
-- · Un alumno no puede leer un día en borrador, ni sus bloques, ni sus ejercicios. El admin ve todo.
-- · Policies RESTRICTIVE nuevas, solo SELECT: se suman (AND) a las que hay. No se toca ninguna policy existente.
-- ============================================================================

begin;

alter table public.planning_days add column if not exists published boolean not null default true;

create or replace function public.planning_day_visible(p_day_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.get_my_role() = 'admin', false)
      or exists (select 1 from public.planning_days d where d.id = p_day_id and d.published);
$$;

create or replace function public.planning_block_visible(p_block_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.get_my_role() = 'admin', false)
      or exists (select 1 from public.planning_blocks b join public.planning_days d on d.id = b.day_id
                 where b.id = p_block_id and d.published);
$$;

grant execute on function public.planning_day_visible(uuid), public.planning_block_visible(uuid) to anon, authenticated;

drop policy if exists "Solo publicado (borradores)" on public.planning_days;
create policy "Solo publicado (borradores)" on public.planning_days
  as restrictive for select to anon, authenticated
  using (published or coalesce(public.get_my_role() = 'admin', false));

drop policy if exists "Solo publicado (borradores)" on public.planning_blocks;
create policy "Solo publicado (borradores)" on public.planning_blocks
  as restrictive for select to anon, authenticated
  using (public.planning_day_visible(day_id));

drop policy if exists "Solo publicado (borradores)" on public.exercise_links;
create policy "Solo publicado (borradores)" on public.exercise_links
  as restrictive for select to anon, authenticated
  using (public.planning_block_visible(block_id));

commit;

-- Verificación: tiene que dar columna = 1, policies = 3, borradores = 0 la primera vez, y rls_activa = 3.
select
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'planning_days' and column_name = 'published') as columna,
  (select count(*) from pg_policies where schemaname = 'public' and policyname = 'Solo publicado (borradores)') as policies,
  (select count(*) from public.planning_days where not published) as borradores,
  (select count(*) from pg_class where oid in ('public.planning_days'::regclass, 'public.planning_blocks'::regclass, 'public.exercise_links'::regclass) and relrowsecurity) as rls_activa;
