-- ============================================================================
-- Referidos de HBrox, etapa 1: quién recomendó a cada persona — 2026-12-28
-- Correr A MANO en el SQL Editor de Supabase, en una sola ejecución. Idempotente.
-- Rollback: 20261228_referidos_ROLLBACK.sql
-- ----------------------------------------------------------------------------
-- · Tabla NUEVA ambassadors. Solo el admin la ve completa. La página pública pide embajadores_activos(), que devuelve
--   únicamente slug y nombre de los activos.
-- · Columna NUEVA pending_subscriptions.referred_by: slug del embajador o 'instagram' | 'erika' | 'gonza' | 'otro'.
-- · Tabla NUEVA referrals: una fila por alumno, con quién lo recomendó. Los cobros se le unen por athlete_id
--   (payments.athlete_id) y el estado sale de profiles.subscription_status.
-- · Trigger NUEVO en pending_subscriptions (AFTER DELETE, por sentencia): process-payment borra el formulario recién
--   después de crear o reactivar el perfil; ahí se copia el dato. Si algo falla solo deja un aviso: NUNCA frena el alta.
--   No se toca ninguna Edge Function.
-- · Cuenta la PRIMERA recomendación de cada persona: si se va y vuelve, no cambia.
-- · Es aparte de sales_ref (código V### del bot de WhatsApp). Un slug no puede tener ese formato.
-- ============================================================================

begin;

-- 1) Embajadores ---------------------------------------------------------------
create table if not exists public.ambassadors (
  id           uuid primary key default gen_random_uuid(),
  display_name text not null check (length(trim(display_name)) between 1 and 60),
  slug         text not null unique
               check (length(slug) between 2 and 40 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
                      and slug !~ '^v[0-9]{3,8}$' and slug not in ('instagram', 'erika', 'gonza', 'otro')),
  instagram    text,
  active       boolean not null default true,
  created_at   timestamptz not null default now()
);
alter table public.ambassadors enable row level security;
revoke all on public.ambassadors from anon, authenticated;
grant select, insert, update, delete on public.ambassadors to authenticated;
drop policy if exists "Admin gestiona embajadores" on public.ambassadors;
create policy "Admin gestiona embajadores" on public.ambassadors
  for all to authenticated
  using (public.get_my_role() = 'admin') with check (public.get_my_role() = 'admin');

create or replace function public.embajadores_activos()
returns table (slug text, nombre text)
language sql stable security definer set search_path = public as $$
  select a.slug, a.display_name from public.ambassadors a where a.active order by lower(a.display_name);
$$;
revoke all on function public.embajadores_activos() from public;
grant execute on function public.embajadores_activos() to anon, authenticated;

-- 2) Respuesta del formulario ----------------------------------------------------
alter table public.pending_subscriptions add column if not exists referred_by text;
alter table public.pending_subscriptions drop constraint if exists pending_referred_by_formato;
alter table public.pending_subscriptions add constraint pending_referred_by_formato
  check (referred_by is null or (length(referred_by) between 2 and 40 and referred_by ~ '^[a-z0-9]+(-[a-z0-9]+)*$'));

-- 3) Referido de cada alumno -------------------------------------------------------
create table if not exists public.referrals (
  id                 uuid primary key default gen_random_uuid(),
  athlete_id         uuid unique references public.profiles(id) on delete set null,
  program            text not null,
  referred_by        text not null,
  ambassador_id      uuid references public.ambassadors(id) on delete restrict,   -- vacío en las opciones fijas
  mp_subscription_id text,                                                        -- suscripción con la que entró
  started_on         date not null default ((now() at time zone 'America/Argentina/Buenos_Aires')::date),
  created_at         timestamptz not null default now()
);
create index if not exists referrals_ambassador_idx on public.referrals (ambassador_id);
alter table public.referrals enable row level security;
revoke all on public.referrals from anon, authenticated;
grant select on public.referrals to authenticated;
drop policy if exists "Admin ve referidos" on public.referrals;
create policy "Admin ve referidos" on public.referrals
  for select to authenticated using (public.get_my_role() = 'admin');

-- 4) Al usarse el formulario para un alta, guardar quién la recomendó ------------------
create or replace function public.guardar_referido()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    insert into public.referrals (athlete_id, program, referred_by, ambassador_id, mp_subscription_id)
    select distinct on (p.id) p.id, b.program, b.referred_by, a.id, p.mp_subscription_id
      from borrados b
      join public.profiles p
        on lower(trim(p.email)) = lower(trim(b.email)) and p.role = 'athlete'
       and p.program = b.program and p.subscription_status = 'active' and p.mp_subscription_id is not null
       -- alta o reactivación hecha con este formulario, no un formulario abandonado que se borra a mano
       and p.subscription_start >= (b.created_at at time zone 'UTC')::date
      left join public.ambassadors a on a.slug = b.referred_by
     where b.referred_by is not null and not b.is_trial
       and (select count(*) from public.profiles x where lower(trim(x.email)) = lower(trim(b.email))) = 1
     -- si llenó el formulario varias veces: el que quedó unido a la suscripción, y si no el último
     order by p.id, (b.trial_claimed_by is not distinct from p.mp_subscription_id) desc, b.created_at desc
    on conflict (athlete_id) do nothing;
  exception when others then
    raise warning 'guardar_referido: no se anotó (%)', sqlerrm;
  end;
  return null;
end;
$$;
revoke all on function public.guardar_referido() from public, anon, authenticated;

drop trigger if exists guardar_referido on public.pending_subscriptions;
create trigger guardar_referido
  after delete on public.pending_subscriptions
  referencing old table as borrados
  for each statement execute function public.guardar_referido();

commit;

-- Verificación: tiene que dar tablas = 2, columna = 1, funciones = 2, trigger_ok = 1, rls_activa = 2.
select
  (select count(*) from information_schema.tables where table_schema = 'public' and table_name in ('ambassadors', 'referrals')) as tablas,
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'pending_subscriptions' and column_name = 'referred_by') as columna,
  (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('embajadores_activos', 'guardar_referido')) as funciones,
  (select count(*) from pg_trigger where tgname = 'guardar_referido') as trigger_ok,
  (select count(*) from pg_class where oid in ('public.ambassadors'::regclass, 'public.referrals'::regclass) and relrowsecurity) as rls_activa;
