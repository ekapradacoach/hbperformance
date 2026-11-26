-- Rollback de 20261126_ventas_ref.sql: saca la consulta del bot, la clave, el trigger, la tabla de ventas con código
-- y la columna del pending (se pierden los códigos guardados). No toca pagos, perfiles ni pendings.
-- La landing sigue funcionando igual: si la columna no existe, guarda el pending sin el código.
begin;
drop function if exists public.ventas_por_ref(text, date, date);
drop table if exists public.sales_ref_keys;
drop trigger if exists guardar_ref_venta on public.pending_subscriptions;
drop function if exists public.guardar_ref_venta();
drop table if exists public.sales_refs;
alter table public.pending_subscriptions drop constraint if exists pending_sales_ref_formato;
alter table public.pending_subscriptions drop column if exists sales_ref;
commit;
