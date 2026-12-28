-- Rollback de 20261228_planificacion_borrador.sql.
-- OJO: al correrlo, los días en borrador pasan a verse en el portal. Antes, revertir el commit del admin.
begin;
drop policy if exists "Solo publicado (borradores)" on public.exercise_links;
drop policy if exists "Solo publicado (borradores)" on public.planning_blocks;
drop policy if exists "Solo publicado (borradores)" on public.planning_days;
drop function if exists public.planning_block_visible(uuid);
drop function if exists public.planning_day_visible(uuid);
alter table public.planning_days drop column if exists published;
commit;
