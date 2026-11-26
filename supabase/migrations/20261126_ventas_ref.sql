-- ============================================================================
-- Código de venta de WhatsApp (ref) asociado al alta y a los cobros — 2026-11-26
-- Correr A MANO en el SQL Editor de Supabase, en una sola ejecución. Idempotente.
-- Rollback: 20261126_ventas_ref_ROLLBACK.sql
-- ----------------------------------------------------------------------------
-- Para qué: el bot de ventas de WhatsApp le da a cada chat un código V### y manda el link de pago con ?ref=V123.
-- La landing guarda ese código en el pending; cuando el pending se usa para dar el alta, queda en `sales_refs`
-- asociado al alumno. El bot consulta con ventas_por_ref() solo código, programa, fecha y tipo.
--
-- · Columna NUEVA pending_subscriptions.sales_ref: 'V' + 3 a 8 dígitos o vacía. Quien entra sin ref no cambia nada.
-- · Tabla NUEVA sales_refs: una fila por alta (o alta de prueba) que vino con código. Solo el admin la lee;
--   nadie la escribe desde el navegador. Si se borra el perfil, se borran sus filas (como `payments`).
-- · Trigger NUEVO en pending_subscriptions (AFTER DELETE): process-payment, confirm-trial y trial-admin borran el
--   pending recién después de crear o reactivar el perfil. Si el pending borrado tenía código y hay un único perfil
--   de alumno con ese mail, se anota. Si algo falla, solo deja un aviso: NUNCA frena el borrado ni el alta.
--   No se toca ninguna Edge Function de pagos.
-- · Tabla NUEVA sales_ref_keys: el hash (sha256) de la clave del bot. Nadie la lee desde afuera.
-- · Función NUEVA ventas_por_ref(p_clave, p_desde, p_hasta): con la clave correcta devuelve, para un rango de hasta
--   93 días (fechas de Argentina), filas { ref, programa, fecha, tipo } con tipo:
--     'alta'   → alta paga que vino con ese código (fecha del alta)
--     'prueba' → alta de la semana de prueba que vino con ese código
--     'cobro'  → cada cobro de MP registrado en `payments` de ese alumno desde el día de su código (incluye el
--                primer cobro del alta, y el primer cobro al terminar la prueba)
--   Sin nombres, mails, ids de alumno ni ids de MP. Clave incorrecta → error 'clave inválida'.
--   Es VOLATILE a propósito: PostgREST solo la deja llamar por POST (la clave nunca va en la dirección).
-- ============================================================================

begin;

-- 1) Código en el pending -----------------------------------------------------
alter table public.pending_subscriptions add column if not exists sales_ref text;
alter table public.pending_subscriptions drop constraint if exists pending_sales_ref_formato;
alter table public.pending_subscriptions add constraint pending_sales_ref_formato
  check (sales_ref is null or sales_ref ~ '^V[0-9]{3,8}$');

-- 2) Ventas con código --------------------------------------------------------
create table if not exists public.sales_refs (
  id          uuid primary key default gen_random_uuid(),
  athlete_id  uuid not null references public.profiles(id) on delete cascade,
  ref         text not null check (ref ~ '^V[0-9]{3,8}$'),
  program     text,
  kind        text not null check (kind in ('alta', 'prueba')),
  linked_at   timestamptz not null default now(),
  linked_day  date not null default ((now() at time zone 'America/Argentina/Buenos_Aires')::date),
  unique (athlete_id, ref, kind, linked_day)
);
create index if not exists sales_refs_linked_day_idx on public.sales_refs (linked_day);
create index if not exists sales_refs_athlete_idx on public.sales_refs (athlete_id);

alter table public.sales_refs enable row level security;
revoke all on public.sales_refs from anon, authenticated;
grant select on public.sales_refs to authenticated;
drop policy if exists "Admin ve ventas con codigo" on public.sales_refs;
create policy "Admin ve ventas con codigo" on public.sales_refs
  for select to authenticated
  using (public.get_my_role() = 'admin');

-- 3) Al consumir el pending, anotar el código ------------------------------------
create or replace function public.guardar_ref_venta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids uuid[];
begin
  begin
    select array_agg(id) into v_ids
      from public.profiles
     where lower(trim(email)) = lower(trim(old.email))
       and role = 'athlete';
    if coalesce(array_length(v_ids, 1), 0) = 1 then
      insert into public.sales_refs (athlete_id, ref, program, kind)
      values (v_ids[1], old.sales_ref, old.program, case when old.is_trial then 'prueba' else 'alta' end)
      on conflict (athlete_id, ref, kind, linked_day) do nothing;
    end if;
  exception when others then
    raise warning 'guardar_ref_venta: no se anotó el código (%)', sqlerrm;
  end;
  return old;
end;
$$;
revoke all on function public.guardar_ref_venta() from public, anon, authenticated;

drop trigger if exists guardar_ref_venta on public.pending_subscriptions;
create trigger guardar_ref_venta
  after delete on public.pending_subscriptions
  for each row
  when (old.sales_ref is not null)
  execute function public.guardar_ref_venta();

-- 4) Clave del bot (solo el hash) ----------------------------------------------
create table if not exists public.sales_ref_keys (
  key_hash   text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
alter table public.sales_ref_keys enable row level security;
revoke all on public.sales_ref_keys from anon, authenticated;

-- 5) Consulta del bot ----------------------------------------------------------
create or replace function public.ventas_por_ref(p_clave text, p_desde date, p_hasta date)
returns table (ref text, programa text, fecha date, tipo text)
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if p_clave is null or length(p_clave) < 32 or length(p_clave) > 200
     or not exists (select 1 from public.sales_ref_keys k
                     where k.key_hash = encode(sha256(convert_to(p_clave, 'UTF8')), 'hex')) then
    raise exception 'clave inválida' using errcode = '28000';
  end if;
  if p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > 92 then
    raise exception 'rango inválido: desde y hasta obligatorios, hasta 93 días' using errcode = '22023';
  end if;

  return query
  select * from (
    select s.ref, s.program as programa, s.linked_day as fecha, s.kind as tipo
      from public.sales_refs s
     where s.linked_day between p_desde and p_hasta
    union all
    select r.ref, p.program as programa, p.paid_at as fecha, 'cobro'::text as tipo
      from public.payments p
      join lateral (
        select s2.ref from public.sales_refs s2
         where s2.athlete_id = p.athlete_id and s2.linked_day <= p.paid_at
         order by s2.linked_at desc
         limit 1
      ) r on true
     where p.method = 'mp'
       and p.paid_at between p_desde and p_hasta
  ) t
  order by t.fecha, t.ref, t.tipo;
end;
$$;
revoke all on function public.ventas_por_ref(text, date, date) from public;
grant execute on function public.ventas_por_ref(text, date, date) to anon, authenticated;

commit;

-- ----------------------------------------------------------------------------
-- Verificación: tiene que dar columna = 1, tablas = 2, trigger = 1, funcion = 1.
select
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'pending_subscriptions' and column_name = 'sales_ref') as columna,
  (select count(*) from information_schema.tables
    where table_schema = 'public' and table_name in ('sales_refs', 'sales_ref_keys')) as tablas,
  (select count(*) from pg_trigger where tgname = 'guardar_ref_venta') as trigger,
  (select count(*) from pg_proc where proname = 'ventas_por_ref') as funcion;

-- ----------------------------------------------------------------------------
-- Crear la clave del bot (correr APARTE, una sola vez). Muestra la clave UNA vez: copiarla al .env del bot.
-- En la base queda solo el hash. Para cambiarla: borrar la fila vieja de sales_ref_keys y volver a correr esto.
--
-- with k as (select replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') as clave),
--      ins as (insert into public.sales_ref_keys (key_hash)
--              select encode(sha256(convert_to(clave, 'UTF8')), 'hex') from k)
-- select clave from k;
