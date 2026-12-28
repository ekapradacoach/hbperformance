# Lanzamiento de HBrox (sobre la estructura de CrossFit)

Por dentro el programa sigue siendo `crossfit` (plan de MP, base, portal, planificación). Solo cambia el nombre que se ve.

**No guardes acá nombres, mails ni ids: el repo es público.** Las consultas devuelven solo cantidades.

Fuente sobre MP: en "Modificar" un plan, lo que está en **"Para todos los clientes"** (nombre, descripción, **monto** y código) también cambia a los que ya están suscriptos.
https://www.mercadopago.com.ar/developers/es/docs/subscription-plans/manage-subscription-plan

> **2026-12-28:** no hay alumnos activos de CrossFit, así que los pasos 1 y 2 no hacen falta. Pasos 4 y 7 hechos: el checkout de MP muestra HBrox a $22.500.

## Antes del 28/12

### 1. Cuántos alumnos actuales van a pagar la mitad

Como el plan es el mismo, a los alumnos actuales de CrossFit que se les cobre mientras el precio está bajo también se les cobra la mitad.

```sql
select count(distinct p.athlete_id) as les_toca_en_la_preventa,
       (select count(*) from profiles where role = 'athlete' and program = 'crossfit' and subscription_status = 'active') as activos_crossfit,
       (select count(*) from profiles where role = 'athlete' and program = 'crossfit' and subscription_status = 'active' and custom_price is not null) as con_precio_propio
from payments p join profiles a on a.id = p.athlete_id
where a.program = 'crossfit' and a.subscription_status = 'active' and p.method = 'mp'
  and p.paid_at >= current_date - 35 and extract(day from p.paid_at) in (28, 29, 30, 31, 1, 2);
```

Si `con_precio_propio` no es 0, mirá en MP qué monto tienen: cambiar el precio del plan puede pisárselo.

### 2. Avisarles a los alumnos actuales

El nombre del plan en MP también les cambia a ellos. Avisales que CrossFit pasa a HBrox y desde cuándo.

### 3. Nombre en la base

```sql
update programs set name = 'HBrox' where slug = 'crossfit' returning slug, name;
```

**Tiene que dar:** 1 fila. Volver atrás: el mismo update con el nombre anterior.

### 4. Mercado Pago (cuenta de trabajo)

Planes → plan de CrossFit → ⋮ → Modificar → cambiar **solo el nombre** a HBrox. El precio, todavía no. Lo mismo con el plan de la semana de prueba de CrossFit, si lo usás.

### 5. Función `trial-reminders`

Deployarla desde el panel con el código del repo, con la misma configuración de Verify JWT que tiene hoy. Solo cambia el nombre en los mails de la semana de prueba.

### 6. Planificación

La del 4/1 se carga en el programa HBrox (el que era CrossFit). Quien se suscriba el 28/12 ve desde el lunes 28/12: dejá esa semana con una bienvenida o vacía.

## 28/12, a primera hora

### 7. Bajar el precio en MP

Planes → HBrox → Modificar → **monto a la mitad**. La página cambia sola a las 00:00; si el monto no está bajado, la página dice la mitad y MP cobra el precio entero.

**No cambies el precio en ⚙️ Configuración del admin:** lo usan Finanzas y la semana de prueba. La página calcula la mitad sola.

### 8. Control

Abrí la página, tocá Suscribirme con tus datos y mirá que el checkout de MP muestre la mitad. No hace falta pagar.

## 3/1, a primera hora

### 9. Volver a subir el precio en MP

Planes → HBrox → Modificar → **monto normal**. Se aplica a todos, también a los de la preventa: su segundo cobro sale al precio normal.

### 10. Control

En MP → Clientes, abrí uno de la preventa → Ver detalles: el precio actual tiene que ser el normal. **Límite: 27/1**, porque el 28/1 empiezan los segundos cobros.

### 11. Recordatorio

Entre el 24/1 y el 26/1, un WhatsApp a los de la preventa con la fecha y el monto del próximo cobro.
