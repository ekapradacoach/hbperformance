# Referidos de HBrox, etapa 1

**No guardes acá nombres ni datos de embajadores o alumnos: el repo es público.** Los embajadores se cargan solo en Supabase.

## 1. SQL
Pegá y corré completo `supabase/migrations/20261228_referidos.sql`.

**Tiene que dar:** `tablas 2`, `columna 1`, `funciones 2`, `trigger_ok 1`, `rls_activa 2`.

## 2. Cargar un embajador
Cambiá los datos y corré. El slug va en minúscula, sin espacios ni acentos (podés usar guiones).

```sql
insert into ambassadors (display_name, slug, instagram)
values ('Nombre Visible', 'slug', '@usuario') returning display_name, slug, active;
```

Su link: `https://hbperformance.fit/hbrox.html?ref=slug`

Para sacarlo del desplegable sin perder su historial (no lo borres):

```sql
update ambassadors set active = false where slug = 'slug' returning slug, active;
```

## 3. Publicar la página
Avisar para el commit. Después abrir el link del embajador y mirar que aparezca ya elegido.

## 4. Ver quién recomendó a cada alumno
Meses pagados y neto por alumno. La comisión sale de acá en la etapa 3.

```sql
select r.started_on as desde, r.referred_by as recomendado_por,
       split_part(p.full_name, ' ', 1) || ' ' || left(split_part(p.full_name, ' ', 2), 1) as alumno,
       p.subscription_status as estado, count(pay.id) as cobros, coalesce(sum(pay.net_amount), 0) as neto,
       count(*) filter (where pay.id is not null and pay.net_amount is null) as cobros_sin_neto
from referrals r
left join profiles p on p.id = r.athlete_id
left join payments pay on pay.athlete_id = r.athlete_id and pay.program = r.program and pay.method = 'mp' and pay.paid_at >= r.started_on - 1
group by 1, 2, 3, 4 order by 1 desc;
```

## Volver atrás
Revertir el commit y, si hace falta, `20261228_referidos_ROLLBACK.sql` (**borra embajadores y referidos**).
