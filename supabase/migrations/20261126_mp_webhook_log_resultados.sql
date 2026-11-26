-- ============================================================================
-- mp_webhook_log: dos resultados nuevos — 2026-11-26
-- Correr A MANO en el SQL Editor de Supabase, ANTES de deployar process-payment. Idempotente.
-- Rollback: 20261126_mp_webhook_log_resultados_ROLLBACK.sql
-- ----------------------------------------------------------------------------
-- · registrado_por_pago: cobro registrado desde un aviso `payment` (segunda vía).
-- · registrado_por_busqueda: cobro registrado al buscar en MP las cuotas de una suscripción vinculada cuando el aviso
--   de cuota llegó sin cobro.
-- Si process-payment se deploya antes que este SQL, esas filas no se guardan (el aviso se procesa igual).
-- No cambia ningún dato.
-- ============================================================================

begin;

alter table public.mp_webhook_log drop constraint if exists mp_webhook_log_result_check;
alter table public.mp_webhook_log add constraint mp_webhook_log_result_check
  check (result in ('registrado', 'registrado_por_pago', 'registrado_por_busqueda', 'ya_estaba', 'cobro_sin_registrar', 'saltado', 'error'));

commit;

-- Verificación: tiene que mostrar los 7 resultados.
select pg_get_constraintdef(oid) as resultados
from pg_constraint where conname = 'mp_webhook_log_result_check';
