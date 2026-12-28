# Planificación en borrador hasta publicar

Lo que ya está cargado queda publicado. Lo nuevo nace en borrador y los alumnos no lo ven hasta tocar "Publicar".

## 1. SQL
Pegá y corré completo `supabase/migrations/20261228_planificacion_borrador.sql`.

**Tiene que dar:** `columna = 1`, `policies = 3`, `borradores = 0`, `rls_activa = 3`. Si algo no coincide, frená.

## 2. Que los alumnos sigan viendo lo de siempre
Entrá al portal con una cuenta de alumno: la sesión de hoy tiene que estar igual que antes.

## 3. Publicar el admin
Avisar para el commit. Después, recargar el admin con Ctrl + F5.

## 4. Probar (con la cuenta de prueba de HBrox)
1. Admin → Planificación → HBrox → un día de la semana del 4/1 que esté vacío → agregá un bloque. Dice **Borrador**.
2. En el portal, con la cuenta de prueba, ese día **no aparece**.
3. Admin → **Publicar sesión**. Recargá el portal: ahora aparece.
4. **Pasar a borrador**: deja de verse.
5. Vista mes → **Publicar semana**: aparecen todas las sesiones que tengan bloques.

## Volver atrás
1. Revertir el commit del admin.
2. `supabase/migrations/20261228_planificacion_borrador_ROLLBACK.sql`. **Ojo:** los borradores pasan a verse.
