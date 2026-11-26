-- ============================================================================
-- Rollback de 20261126_mp_webhook_log_resultados.sql — Correr A MANO en el SQL Editor. Idempotente.
-- Vuelve a los 5 resultados originales. Las filas con los resultados nuevos pasan a 'registrado' (el motivo se
-- conserva) para que la restricción se pueda volver a crear. Antes, volver process-payment a la versión anterior:
-- si no, los avisos que registren por esas vías no van a poder guardar su fila.
-- ============================================================================

begin;

update public.mp_webhook_log
set result = 'registrado'
where result in ('registrado_por_pago', 'registrado_por_busqueda');

alter table public.mp_webhook_log drop constraint if exists mp_webhook_log_result_check;
alter table public.mp_webhook_log add constraint mp_webhook_log_result_check
  check (result in ('registrado', 'ya_estaba', 'cobro_sin_registrar', 'saltado', 'error'));

commit;

select pg_get_constraintdef(oid) as resultados
from pg_constraint where conname = 'mp_webhook_log_result_check';
