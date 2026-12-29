# CLAUDE.md — HB Performance App

> Leer este archivo completo antes de tocar cualquier código.
> Para historial detallado ver `CONTEXTO.md`.

## Qué es el proyecto
Portal web para atletas y admins de HB Performance.
Atletas acceden a su planificación diaria, estadísticas y comunidad.
Admins (Erika y Gonza) cargan planificaciones, gestionan alumnos y ven métricas.
Sin framework — HTML estático + CSS embebido + vanilla JS + Supabase.

## Stack
- HTML estático, CSS en `<style>`, JS en `<script>` — sin npm, sin build
- Supabase JS v2 via CDN: `https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2`
- Cliente global `sb` expuesto por `supabase.js` (incluir SIEMPRE antes de cualquier script)
- No hay backend propio — todo via Supabase PostgREST + Auth + Storage + Edge Functions

## Supabase
| Campo | Valor |
|-------|-------|
| Project URL | `https://frjlafrgdcbomdnentbe.supabase.co` |
| Publishable key | `sb_publishable_fx4VccMrxdC3j8ObKnxX7A_GSNoai80` |

`supabase.js` (en la raíz del proyecto, NO dentro de `app/`) ya está creado y expone el
cliente global `sb`. Cargar SIEMPRE el CDN de Supabase antes que `supabase.js`.

## Estructura de archivos
HB Performance/
├── index.html
├── crossfit.html
├── hybrid.html
├── fuerza-corredores.html
├── asesoria-erika.html
├── asesoria-gonza.html
├── supabase.js
├── app/
│   ├── login.html            ← ✅ creado (login funcional con Supabase Auth)
│   ├── set-password.html     ← ✅ activación de cuenta (invite/recovery → crea contraseña → dashboard)
│   ├── dashboard.html        ← ✅ portal del atleta (SPA: Inicio + placeholders programa/estadísticas/mensajes/perfil)
│   ├── programa.html
│   ├── perfil.html
│   ├── estadisticas.html
│   └── comunidad.html
├── admin/
│   ├── index.html            ← ✅ dashboard + sección Planificación (SPA: programas, asesorías, editor de bloques)
│   ├── alumnos.html
│   ├── mensajes.html
│   └── metricas.html
└── images/

Nota: la "Planificación" NO es una página aparte — vive dentro de `admin/index.html` como vista SPA
(links del sidebar con `data-view` cambian de vista sin recargar). No existe `planificacion.html`.
**Comentarios de atletas en el editor** (`attachAthleteComments`, solo lectura, bajo cada bloque): trae
`block_completions.comment` + fotos (`block_images`). En **asesorías** → un comentario por bloque
(`b.athleteComment`, `athleteCommentHtml`). En **grupales** (2026-09-29) → varios atletas por bloque compartido
(`b.athleteComments` array, `athleteCommentsListHtml`): dedup por atleta (completación más reciente), orden
reciente→viejo, **colapso 3 + "Ver más"** (estilo `rank-toggle`). Fotos → clic abre `#modalBlockImg`. Se ven
navegando al programa + la fecha exacta del bloque; comentarios de bloques borrados/recreados quedan huérfanos.
Lo mismo con **Alumnos**: es la vista `#view-alumnos` dentro de `admin/index.html` (no existe
`alumnos.html`). Gestión de alumnos: tabs Activos/Inactivos/Todos + filtro por programa + buscador,
tabla, y **panel lateral slide-in** con ver/editar/dar de baja/eliminar e "Ir a planificación".
La tabla usa **colapso "Ver más"** (`#alMore`, `renderAlumnos`, tanda `AL_BATCH=20` en `alShown`): muestra
20 y suma de a 20; el colapso aplica sobre el resultado YA filtrado y se resetea a la 1ª tanda al cambiar
tab/programa/búsqueda o recargar (2026-09-10). No hay scroll infinito ni paginación server-side (filtra en cliente).
Las acciones por fila son un **menú "⋮"** (`.al-kebab` → popup compartido `#alRowMenu`, estilo `.day-ctx-menu`
`position:fixed` para no recortarse en el scroll de la tabla) con Ver / Registrar pago / Dar de baja (esta última
solo si el alumno está activo) — deja la fila en una sola línea (2026-09-10).
Idem **Mensajes**: vista `#view-mensajes` (no existe `mensajes.html`). Chat en tiempo real (Supabase
Realtime): columna izq de canales (Programas = chat grupal por slug; Asesorías = chat privado
`dm_<athlete_id>`), columna der con la conversación. Los mensajes se guardan en `messages.channel`.
Idem **Métricas**: vista `#view-metricas` (no existe `metricas.html`). Selector de mes + 4 secciones
(la card de **Ingresos se migró al tab 💰 Pagos** — 2026-09-10): distribución de alumnos por programa (barras CSS),
evolución 6 meses (**desde 2026-11-15 sale de `subscription_events`**: altas = nuevas · vuelven · pruebas convertidas,
bajas en el mes en que termina el acceso, neto y activos al cierre; ver la tabla más abajo), **ranking de actividad**
(**función `admin_ranking_actividad(desde, hasta)`** en la base, una fila por alumno; antes bajaba toda `block_completions`
y la API cortaba en 1000 filas; mes por día de Argentina. Conteo del
**mes seleccionado**, "Última actividad" **global**; incluye a TODOS los alumnos —0 completions figuran con 0/"—";
**selector de programa** + **selector de período** ("Mes seleccionado" / "Histórico (todo)", `#rankPeriod`;
el encabezado de la columna cambia (mes)↔(histórico)) + toggle **"Ver ranking completo"** que expande del
top-5 a todos — 2026-09-10), y actividad de chats del mes (top-3 canales, barras). Barras CSS puras, sin librerías.
**Ficha del alumno → Pagos** (finanzas etapa 1, 2026-11-15, `loadPanelPayments`): solo lectura. Todos sus `payments`
(total neto/bruto, fecha del primero, lista) y, si tiene `mp_subscription_id`, los cobros fallidos de ESA suscripción en
`mp_webhook_log` (`charge_status='rejected'` o `invoice_status='recycling'`, uno por `payment_id`; el registro existe desde
el 13/11/2026). Se recarga cada vez que se dibuja la ficha.
**💹 Finanzas**: vista `#view-finanzas` (finanzas etapa 3, 2026-11-15). Tablero solo lectura: selector de mes, filtro
Grupales (crossfit/hybrid/corredores por `program` del pago o evento) / Todo; bloques Ingresos (bruto, comisión MP, neto,
ingreso mensual esperado = activos al cierre × precio, pago promedio), Alumnos (altas, bajas, crecimiento, activos al cierre,
tasa de bajas), Publicidad (gasto, costo por alumno nuevo, retorno, conversión de la prueba con el criterio de 🧪 Pruebas),
Rentabilidad (valor de un alumno = neto por alumno ÷ tasa de bajas promedio de 6 meses, valor÷costo, meses para recuperar,
resultado) y cohortes. Cada tarjeta: variación vs mes anterior (% + diferencia) y ayuda "?". Los cálculos son puros, entre
`FIN-CALC-START` y `FIN-CALC-END`; los prueba `supabase/tests/finanzas-tablero.sim.mjs` (si se tocan, correrla). Lee de a 1000.
**🧾 Gastos**: vista `#view-gastos` (finanzas etapa 2, 2026-11-15). Selector de mes; cards total / publicidad / otros con el
mes anterior; tabla con ✏️ / 🗑️; `#modalGasto` (mes, categoría, concepto, monto). Lee y escribe `expenses`.
Idem **💰 Pagos**: vista `#view-pagos` (tab nuevo, 2026-09-10). Historial de TODOS los pagos (automáticos MP +
manuales) de la tabla `payments`, ordenados por `paid_at` (fecha real del pago, no de carga). Selector de mes
(mismo patrón que Métricas; `paid_at` es DATE → filtro por string 'YYYY-MM-DD', sin desfase UTC). Cards de
**Ingresos netos del mes** (SUM `net_amount`, fallback `amount`) + **Bruto** + nº de pagos. **Subtotales por
programa y por método** (siempre visibles, sobre todo el mes, no dependen del filtro). Filtros cruzables de la
tabla: programa × método (MP automático / transferencia / suscripción MP vieja). Botón **"💵 Registrar pago"**
(y uno **"💵 Pago"** por fila en Alumnos) abre `#modalPago` (cargar/editar): atleta, monto, fecha (default hoy),
canal; **tipo inferido** (1er pago del atleta = alta_nueva, si no renovacion_manual). Al guardar un pago NUEVO:
inserta en `payments` + extiende `profiles.subscription_end` (+1 mes desde el más tarde entre la fecha de pago y
el venc. vigente) y guarda `prev_subscription_end` (snapshot). Si el atleta está `cancelled`, checkbox
**"Reactivar suscripción"** tildado por default → `subscription_status='active'`. **Editar** solo corrige el
registro (NO recalcula venc.). **Anular** (solo manuales): borra la fila y revierte `subscription_end` a
`prev_subscription_end` SOLO si nadie lo cambió desde este pago (si cambió, avisa y no toca). Los pagos MP los
registra `process-payment` solo (ver app/CONTEXTO). Solo admins (RLS `get_my_role()='admin'`).
**Pagos de alumnos eliminados (2026-11-15, `20261115_pagos_conservar.sql`):** `payments.athlete_id` admite vacío y es
`ON DELETE SET NULL` (antes CASCADE: "Eliminar" borraba los pagos). La tabla muestra "Alumno eliminado"; anular un pago manual
así lo borra sin tocar vencimientos.
Idem **Configuración**: vista `#view-config` (⚙️ en el sidebar). Edita la tabla `site_config`
(precios por programa, links MP/PayPal, WhatsApp Erika/Gonza). Guardar → `upsert(onConflict:'key')` con
feedback "✓ Guardado". Las **3 landing de programa** (`crossfit/hybrid/fuerza-corredores.html`) leen
`site_config` al cargar (via CDN Supabase + `supabase.js` en la raíz) y actualizan precios (`#precio-ars`,
`#precio-usd`) y botones (`#btn-mp`, `#btn-paypal`, `#btn-whatsapp`). Si Supabase no responde, quedan
los valores por defecto del HTML (try/catch silencioso). ⚠️ El WhatsApp de las 3 landing grupales usa
`whatsapp_erika` (ajustable). Nota: Métricas todavía usa su `PRICES` hardcodeado, no `site_config`.

**Portal del atleta** (`app/dashboard.html`): SPA con topbar fija (logo + nombre/avatar) y navegación
por tabs — **abajo fija en mobile, arriba (sticky) en desktop** (breakpoint 768px): 🏠 Inicio · 📅 Mi
programa · 📊 Estadísticas · 💬 Mensajes · 👤 Perfil. Guard: `getSession()` → sin sesión va a `login.html`;
si `role='admin'` → `../admin/index.html`; si atleta, carga su `profile`. Filtro de `planning_days`
como en admin: grupal filtra por `program_slug`; asesoría además por `athlete_id` (`dayScope`).
- Vista **Inicio**: saludo, card **HOY** (fecha + programa + nº de bloques del día o "no hay sesión" +
  botón a Mi programa), card **Tu semana** (7 círculos Lun-Dom), **Próximos días** (3 futuros con
  planificación), **Comunidad** (último `community_posts`; botón "Ver comunidad →" abre la vista Comunidad).
  ⚠️ La card **Comunidad se OCULTA para atletas de asesoría** (`IS_ASESORIA` → `#cardComunidad`
  `display:none` en `loadInicio`, sin cargar `loadCommunity`): la comunidad es solo para programas grupales.
  La vista `comunidad` sigue existiendo en el código pero queda inaccesible para asesorías (sin card ni botón).
  **Fechas clickeables (2026-09-10):** los círculos de **Tu semana**, los ítems de **Próximos días** (Inicio) y
  el **Historial** + la **adherencia "📊 Tu semana"** (Estadísticas) son clickeables → helper `goToProgramaDay(ds)`
  (`progDate=ds; progMode='day'; showView('programa')`, reusa el flujo de `enterPrograma`/`loadProgramaDay`, igual
  que el botón HOY y el calendario) → abre **Mi programa** en ese día. Si el día no tiene sesión, `loadProgramaDay`
  muestra "No hay sesión para este día 💤" (todas las fechas navegan igual). **Excluidos** a propósito: historial
  de **RM** (`renderMisRm`, son fechas de medición, no sesiones) y la fecha del último post de **Comunidad**.
- Vista **Mi programa** (✅ desarrollada): toggle **Vista día / Vista mes**. *Día*: barra con ← →
  fecha + botón "Hoy"; si no hay planificación "No hay sesión para este día 💤"; si hay, lista de
  bloques. Cada bloque = card borde-izq dorado con: título dorado + **checkbox custom "Completado"**
  (INSERT/DELETE en `block_completions`, optimista; carga tildado si ya existe), contenido
  `white-space:pre-line`, sección **Ejercicios** (chips desde `exercise_links`; click → modal con embed
  YouTube), y **comentario** (💬 Comentar / ✏️ Editar → `block_completions.comment`; comentar crea la
  completion si no existía, marcando el bloque completado). **Fotos en el comentario** (hasta 5): en el
  editor de comentario, botón "📷 Agregar fotos" (input múltiple `image/*`) → preview de miniaturas 80px
  con × para quitar antes de guardar; al guardar sube al bucket **`block-images`**
  (`{athlete_id}/{block_id}/{filename}`) + INSERT en `block_images`. Las ya subidas se muestran como
  miniaturas (`.pb-img`) clickeables → modal de imagen, cada una con × para eliminar (Storage + tabla).
  Bloque completado: opacity 0.7 + título tachado. *Mes*: calendario Lun-Dom con nav ← →; punto dorado = con planificación, **fondo verde
  #1a3a1a = todo completo, amarillo #3a3a1a = algunos**, borde dorado punteado = hoy; click en día → vista día.
- Vista **Estadísticas** (✅ desarrollada): selector de período (Esta semana / Este mes / Últimos 3
  meses — solo afecta las 2 primeras cards). **4 cards**: Sesiones completadas (días con ≥1 completion
  en el período), Bloques completados (count en el período), Racha actual y Mejor racha. **Racha
  basada en la planificación** (`computeStreaks`, corregido 2026-07-23): solo cuentan los días
  **evaluables** = con planificación cargada para el atleta (`statsPerDate[ds].total > 0`); los días
  **sin planificación se ignoran** (no cortan ni suman, se saltan). Un día planificado con ≥1 bloque
  completado **suma**; un día planificado con 0 completados **corta**. La consecutividad es sobre la
  secuencia de días planificados (los huecos sin plan no rompen la cadena). *Racha actual*: desde el
  día evaluable más reciente hacia atrás, con **gracia para hoy** (si hoy está planificado pero aún sin
  completar, no corta). *Mejor racha*: corrida más larga en todo el historial. El badge "Racha de 7
  días" usa esta misma `best`. **Adherencia
  semanal**: 7 barras verticales CSS (Lun-Dom) con % de bloques completados por día. **Historial**:
  últimos 14 días planificados (fecha + programa + "X/Y bloques" con mini-barra + ✅/🟡/⭕). **Logros**:
  4 badges (Primera sesión, Semana perfecta, Racha de 7 días, 30 sesiones) — dorado desbloqueado / gris
  con candado bloqueado (calculados sobre TODO el historial). Datos: 1 query de `block_completions` del
  atleta (todo el historial) + 1 de `planning_blocks` con embed `planning_days!inner(date,program_slug,
  athlete_id)` filtrando por scope (evita `.in()` gigante). Las barras animan con `setTimeout` (no
  `requestAnimationFrame`, que se pausa en pestañas en 2º plano).
- Vista **Mensajes** (✅ desarrollada): el atleta ve **un solo canal** (sin lista): grupal → `channel =
  su program` ("Chat CrossFit" + "N miembros"); asesoría → `channel = 'dm_' + auth.uid()` ("Chat con
  Erika/Gonza Prada/Gonda" + "Asesoría privada"). Mensajes (últimos 50, orden cronológico) con avatar +
  nombre + hora; los propios a la derecha en dorado, ajenos a la izquierda; los del admin llevan badge
  **"Coach"**. Input + Enter/botón para enviar (INSERT optimista + dedupe por id). **Realtime** (`sb.channel
  ('chat_'+canal).on(postgres_changes INSERT filter channel=eq.X)`), se desuscribe al salir de la vista.
  Marca leídos al abrir (`UPDATE read=true WHERE channel=X AND from_id != uid AND read=false`). La vista
  usa `position:fixed` entre topbar y tabbar (el área de mensajes scrollea internamente).
  **Separadores de fecha (2026-08-13 (l)):** el chat inserta un chip centrado ("Hoy" / "Ayer" / "Lun 18 ago",
  + año si es de otro año) al cambiar de día entre mensajes (helper `fmtDaySep`/`dayKey`/`daySepNode`, var
  `chatLastDay`); antes solo se veía la hora. **Mismo cambio en el admin** (`admin/index.html`, clase `.msg-daysep`,
  var `msgLastDay`) — son 2 lugares de código distintos (el chat no comparte componente entre atleta y admin).
  ⚠️ **Nombres en el chat (RLS):** el atleta NO puede leer perfiles ajenos por RLS → los nombres se resuelven por
  **2 vistas "definer"** que siembran `chatSenderCache` en `enterMensajes` (con fallback en realtime vía
  `resolveChatSender` en `appendChatMessage`):
  · **`coach_directory`** (`loadCoachNames`) → nombre real del coach (Erika/Gonza) + badge "Coach" (`role='admin'`).
  · **`athlete_directory`** (`loadPeerNames`, solo grupal) → nombre real de los **atletas pares del MISMO programa
    grupal** (la vista está **acotada por `auth.uid()`** a `program in (crossfit/hybrid/corredores)` = el del que
    consulta → **no expone otros programas ni la lista completa**; solo id+full_name). Fallback si no resuelve:
    grupal→"Atleta" (sin badge), asesoría→"Coach". El **contador "N miembros"** del header grupal también sale de
    `athlete_directory` (antes contaba sobre `profiles`, que la RLS limitaba a la fila propia → decía "1 miembro").
  **Ambas vistas requieren correr su DDL** (ver CONTEXTO 2026-08-06 / 2026-08-13 (g)/(h)). Sin migración de datos:
  el nombre no se guarda en `messages`, se resuelve en vivo por `from_id` → apenas existe la vista, se arreglan
  todos los mensajes (viejos y nuevos).
- Vista **Perfil** (✅ desarrollada): 3 cards. **Datos personales** (**avatar 80px con FOTO o iniciales**;
  nombre + teléfono editables, email solo lectura; "✏️ Editar datos" → inputs con borde dorado → "Guardar"
  `UPDATE profiles`; feedback toast "✓ Datos actualizados"; refresca topbar/avatar/saludo). **Foto de
  perfil**: el avatar de la card es clickeable (overlay 📷 al hover) → selector `image/*` (máx 5 MB) →
  sube al bucket **`avatars`** (path fijo `{athlete_id}/avatar.jpg`, `upsert:true`) → `UPDATE profiles SET
  avatar_url` (URL pública) → `refreshAvatars()` repinta **topbar + card de perfil** en el acto (con
  cache-buster `?v=Date.now()`). Si `avatar_url` existe se muestra la foto (`<img class="av-img">`) en
  topbar y perfil; si no, iniciales (`paintAvatar`/`avatarSrc`). Valida tipo y tamaño (toast si falla);
  degrada si falta el bucket/columna. **Mi
  suscripción** (badge de programa con colores del admin + badge de estado Activo/Cancelado/Pendiente;
  fecha inicio/vencimiento; **precio** (solo grupales; asesorías ocultan la fila; `renderSubscription`, fila
  `#pfPrice`): alta manual con `custom_price` cargado → **ese precio ARS** ("$XX.000 / mes"); manual SIN
  `custom_price` (detección `!mp_subscription_id`) → **"A coordinar con tu coach"**; atleta de MP → precio general
  del programa desde `site_config` (2026-08-13 (m)). Texto informativo según estado; si cancelado → botón "Volver a suscribirme" al landing del
  programa; si **activo** → botón "Cancelar suscripción" (outline rojo) que abre un modal de confirmación
  → "Sí, cancelar" muestra "Procesando cancelación…" (spinner) y llama a la **Edge Function real**
  `POST /functions/v1/cancel-subscription` (Bearer = access_token de la sesión). Si `result.ok` → guarda
  `result.subscription_end` en `ATHLETE`, pone `subscription_status='cancelled'`, **re-renderiza** la card y
  el modal dice "…**Seguís con acceso hasta el <fecha>**". `renderSubscription`: cancelado + `subscription_end
  >= hoy` → info **"Cancelada. Seguís con acceso hasta el <fecha>."** (badge Cancelado, se oculta "Cancelar",
  aparece "Volver a suscribirme"); si ya venció → texto genérico de cancelada. Si error (o `ok:false`) →
  `showCancelError`: "No se pudo cancelar" + `result.error` en rojo + botón **WhatsApp** `wa.me/5491159574043`
  + "Cerrar" (sin tocar el estado).
  ⚠️ La Edge Function **`cancel-subscription`** (`supabase/functions/`, deploy con `verify_jwt` ON): identifica
  al atleta por su JWT (`getUser`), toma `mp_subscription_id`, hace GET+PUT `status:cancelled` a MP, y setea
  `subscription_status='cancelled'` + `subscription_end` = `next_payment_date` (fallback: `subscription_start`
  + ciclos mensuales). ✅ El **corte de acceso al vencer `subscription_end` YA está hecho** (guard en
  `init()`: cancelada + `subscription_end < hoy` → pantalla `#expiredScreen` "Tu suscripción venció"). **Corte por
  cobro fallido (2026-09-27, basado en INTENTOS no en días):** el server escribe `profiles.payment_grace_until` y
  `init()` corta cuando `hoy > payment_grace_until` (`showPaymentFailedScreen`), o muestra banner de gracia si aún
  no venció. Antes era plazo fijo de 3 días (`PAYMENT_GRACE_MS`, eliminado) que cortaba antes de que MP reintentara.
  Ahora: 1er fallo → grace_until = +15 días (backstop) + banner; 2do fallo REAL de MP → grace_until = ahora (corte
  ya). El banner ya NO promete un nº de días (el próximo intento de cobro define el acceso). **Seguridad**
  ("Cambiar contraseña" → `resetPasswordForEmail` + toast; "Cerrar sesión" → `signOut` → `login.html`,
  botón outline rojo al hover).
- Vista **Comunidad** (✅ desarrollada): NO es un tab — se entra desde el botón "Ver comunidad →" de la
  card Comunidad de Inicio (`showView('comunidad')`), con "← Volver" en el header. **Feed del programa
  del atleta** (`community_posts WHERE program_slug = su programa ORDER BY created_at DESC LIMIT 20`, join
  autor). Cada post: avatar + nombre + badge "Coach" si admin + fecha relativa (`fmtRelative`), texto
  `pre-line`, acciones **👍 likes (toggle → tabla `post_likes`, optimista, botón dorado si likeó + anim
  scale) · 💬 count · "Ver comentarios"** (expande sección con lista + input inline → INSERT
  `community_comments`), y **🗑️ Eliminar solo en los posts propios**. Los posts con **imágenes** las
  muestran en una grilla (máx 3 columnas, `.com-imgs`) debajo del texto; click en una → modal de imagen.
  Botón **"+ Nueva publicación"** → modal con textarea **+ "📷 Agregar fotos" (hasta 5)** (preview con ×);
  al publicar → INSERT `community_posts` → sube las fotos al bucket **`community-images`**
  (`{author_id}/{post_id}/{filename}`) + INSERT en `community_images` → se prepende al feed. **Realtime**: nuevos posts (filter
  `program_slug=eq.X`) se prependen; nuevos comentarios se agregan a su post si está expandido (dedupe por
  id; se desuscribe al salir). Fade-in en posts/comentarios nuevos.
**El portal del atleta (`app/dashboard.html`) está funcionalmente completo** (Inicio + Mi programa +
Estadísticas + Mensajes + Perfil + Comunidad).
⚠️ Requiere policies RLS del lado atleta: **SELECT** en planning_days/blocks/exercise_links/community_posts;
**INSERT/UPDATE/DELETE** en `block_completions` (propias); **UPDATE** de su propio `profiles` (Perfil);
para el chat, **SELECT/INSERT/UPDATE** en `messages` limitado a su canal (`channel = su program` o
`'dm_'+auth.uid()`) + Realtime en `messages`; y para la comunidad, **SELECT/INSERT** en `community_posts`
y `community_comments` de su programa + **DELETE** de los propios posts + `post_likes` (FOR ALL propios) +
Realtime en `community_posts` y `community_comments`. Si faltan, las vistas degradan a estados vacíos /
avisan el error.

Alta de atleta (⚠️ ahora **los 5 programas**, no solo asesorías): el modal "Asignar atleta" NO hace INSERT
directo en `profiles`. Llama a la **Edge Function `create-athlete`** (`POST /functions/v1/create-athlete`,
Bearer = access_token del admin, body `{ full_name, email, phone, program, subscription_end, custom_price,
hybrid_variant, redirectTo }`) que crea el user en Auth (invite **siempre**) + el profile y responde
`{ ok }` o `{ ok:false, error }`. El modal permite elegir cualquiera de los 5 programas + "Pagado hasta"
(→`subscription_end`) + precio manual (→`custom_price`) + plan de Hybrid (→`hybrid_variant`, solo si hybrid).
El código de la function **ya está versionado en el repo** (`supabase/functions/create-athlete/index.ts`);
⚠️ **falta (re)deployarla en Supabase** tras cambios (ver CONTEXTO.md 2026-07-27).

**Fijar contraseña temporal (sin mail)** — panel del alumno, botón **"🔑 Fijar contraseña temporal"** (`spSetPw`
→ modal `#modalSetPw`): genera una contraseña aleatoria (editable), llama a la Edge Function **`set-athlete-password`**
(`POST /functions/v1/set-athlete-password`, `verify_jwt` ON, Bearer = access_token del admin, body
`{ athlete_email, new_password }`) que valida `role='admin'` (patrón create-athlete) y hace
`admin.auth.admin.updateUserById(id, { password })` resolviendo el id por email desde `profiles`. Si OK, muestra la
contraseña en pantalla con botón "Copiar" para pasarla por WhatsApp. Sirve para destrabar alumnos cuando el invite/
recovery de Supabase falla por prescan de Gmail/Outlook (el link se consume antes de abrirlo). Usa `SERVICE_ROLE_KEY`
(ya existe a nivel proyecto). ⚠️ deploy manual: `supabase functions deploy set-athlete-password` (2026-10-02).

**Editar email del alumno (admin)** (2026-10-26): botón **"✏️ Editar email"** en el panel del alumno (`spEmail`, al lado de
"Fijar contraseña") → modal `#modalEmail` (email actual readonly, email nuevo, checkbox **"Reenviar mail de ingreso"**
tildado por default) → Edge Function **`update-athlete-email`** (`verify_jwt` ON, mismo chequeo de `role='admin'` por
JWT). Body `{ old_email, new_email, resend_invite }` → `{ ok, mail: 'resend'|'supabase'|'none', mail_error? }` |
`{ ok:false, error }`. Valida formato, que el nuevo no exista en `profiles` ni en `auth.users` (listUsers paginado,
case-insensitive) y lo guarda en minúsculas. Orden: `updateUserById(id, { email, email_confirm: true })` → `profiles.email`;
si falla profiles, **revierte el email en Auth**. **Mail de ingreso = RECOVERY link, no invite**: `inviteUserByEmail`
falla con usuarios que ya existen (y acá queda confirmado); el recovery link entra igual a `set-password.html` (lee el
`access_token` del hash sea invite o recovery). Vía principal: `admin.generateLink({type:'recovery'})` + mail propio por
**Resend** ("Activá tu cuenta", mismo remitente que process-payment); fallback `resetPasswordForEmail` (mail estándar de
Supabase) si Resend falla o no hay `RESEND_API_KEY`. Si el mail falla, el email igual queda cambiado (ok:true + aviso en
el modal → usar "Fijar contraseña temporal"). `#modalSetPw` y `#modalEmail` tienen `z-index: 300` para quedar por encima
del panel lateral (z 260; antes "Fijar contraseña" se abría detrás). ⚠️ deploy manual: `supabase functions deploy
update-athlete-email`.

**Dominio de producción:** el sitio vive en **`https://hbperformance.fit`**. Todos los `redirectTo` de
`resetPasswordForEmail` (login "¿Olvidaste tu contraseña?" y Perfil "Cambiar contraseña") apuntan
**hardcodeados** a `https://hbperformance.fit/app/set-password.html` (antes usaban `window.location.origin`).
El invite de la Edge Function `create-athlete` debe usar el mismo redirect (la llamada desde el admin manda
`redirectTo: 'https://hbperformance.fit/app/set-password.html'` en el body; la function —fuera de este
repo, en Supabase— debe honrarlo). ⚠️ Estas URLs también tienen que estar en la allowlist de **Redirect
URLs** de Supabase Auth.

**Activación de cuenta (`app/set-password.html`)**: página a la que llega el atleta nuevo desde el link
de invitación/recuperación del email (`create-athlete` genera el invite; también la usa "Cambiar
contraseña" y "¿Olvidaste tu contraseña?" con `redirectTo` a esta página, ya en dominio de producción).
`set-password.html` en sí NO envía emails (consume el token y llama `updateUser`). Misma identidad visual que
`login.html`. Tiene **4 estados** en una sola card: (1) **cargando** — spinner + "Verificando tu
invitación" mientras detecta el token; (2) **formulario** — "Activá tu *cuenta*" + 2 campos (nueva
contraseña / repetir, mín. 8) + botón dorado "ACTIVAR CUENTA", valida coincidencia y longitud (error en
rojo); (3) **link inválido/expirado** — ⚠️ + "Este link ya fue usado o expiró" + botón WhatsApp
`wa.me/5491159574043`; (4) **éxito** — ✅ mensaje verde "¡Cuenta activada! Redirigiendo…" → `dashboard.html`
a los 2 s. **Detección del token** (`detectInvite`): `getSession()` (Supabase parsea el hash con
`detectSessionInUrl`) → si no, parseo manual del hash `#access_token=...` (`setSession`) y detección de
`error`/`error_description` en el hash → si nada aparece en ~4 s, estado inválido. También escucha
`onAuthStateChange` (marca listo si llega sesión). Crear contraseña: `sb.auth.updateUser({ password })`;
si el error es de sesión/JWT expirada → estado inválido. No requiere tablas nuevas (usa solo Auth).

**Entrada al portal desde la landing:** el navbar de `index.html` (raíz) tiene un botón **"Ingresar"**
(`a.btn-ingresar`, último item de `#navLinks`) que apunta a **`app/login.html`**. Es el acceso público
al portal (borde dorado, hover relleno; en mobile va como último item del menú hamburguesa). Ver detalle
en el `CLAUDE.md`/`CONTEXTO.md` de la raíz.

**Landing de asesorías (`asesoria-erika.html` / `asesoria-gonza.html`, raíz):** desde 2026-07-23 **NO
muestran precio ni botones de pago** (se eliminó la sección USD 150/MP/PayPal). En su lugar va una nota
`.asesoria-nota` ("Las asesorías son personalizadas. El valor se coordina directamente con tu coach.") +
el CTA de WhatsApp que ya existía. El valor se coordina 1‑a‑1 con el coach.

Editor de planificación (dentro de `admin/index.html`, para grupos y asesorías) — 4 features:
1. **Vista día / Vista mes** (toggle). La vista mes es un calendario (Lun-Dom) con navegación ← →;
   los días con planificación llevan punto dorado; click en un día → vista día con esa fecha.
2. **Copiar / pegar día** (solo en memoria, se pierde al recargar): botones en la barra de día y
   menú contextual (⋮ / click derecho) en las celdas del calendario. Copia bloques + ejercicios.
2b. **Copiar / pegar semana** (memoria): en la vista mes cada fila tiene un gutter a la izquierda con
   ⋮ → "📋 Copiar semana" / "📌 Pegar semana aquí". Pegar respeta la correspondencia de días
   (Lun→Lun…). Si algún día destino ya tiene bloques, pregunta "¿Reemplazar o agregar?".
3. **Ejercicios linkeados por bloque** → tabla `exercise_links` (reemplaza el viejo campo YouTube por
   bloque). Chips por ejercicio; click → modal con embed; × → borrar.
   **Selección múltiple de la biblioteca (2026-11-11):** en el panel "+ Agregar ejercicio", tocar un ejercicio de la
   biblioteca lo tilda/destilda (ya no autocompleta el formulario). `libSelection[blockId]` guarda los ids en el orden
   marcado, aparte de la lista (buscar no la pierde). Caja `.ex-lib-sel`: "N seleccionados", lista numerada con ×,
   "Limpiar" y "Agregar N ejercicios" → `addSelectedExercises` inserta de a uno en ese orden (nombre + video de la
   biblioteca, `touchLibraryUsage`). Los ya vinculados al bloque (mismo nombre, sin mayúsculas/espacios) se muestran
   "✓ Ya en el bloque" sin casilla y se saltean al agregar. Si falla uno, frena y quedan marcados los que faltan.
   "Cancelar" vacía la selección. El formulario manual (nombre + link + "Guardar ejercicio") sigue igual.
   **Orden:** admin (`attachExercises`) y portal leen `exercise_links` ordenado por `created_at`.
4. **Buscador de YouTube** integrado (YouTube Data API v3) dentro del mini-panel de ejercicio.
   ⚠️ La API key está **hardcodeada en el JS del front** (`YT_API_KEY`, pública) — restringirla por
   dominio en Google Cloud; idealmente moverla a una Edge Function más adelante.
4b. **Escala RPE por bloque** (2026-11-11) — **casilla "RPE"** al lado de "+ Vincular RM". Se guarda como la marca
   **`[[rpe]]`** al final de `planning_blocks.content` (sin columna nueva), pero **el editor nunca la muestra**: el
   textarea tiene el texto sin la marca (`removeRpeMark`) y al guardar se arma con `contentWithRpe(texto, tildada)`
   (también al vincular un RM). Si alguien la escribe a mano, se saca del texto y se tilda la casilla. Viaja al
   copiar/pegar día y semana. En el portal (`blockCardHtml`) la marca no se muestra y el bloque
   lleva un botón **"📊 RPE"** que abre el modal `#rpeModal` con la escala de Borg CR-10 (0–10, colores fijos en
   `RPE_SCALE`), solo informativo: no guarda nada. Se cierra con la X, tocando afuera o con Escape.
5. **Comentario + fotos del atleta (solo lectura)** — cuando el editor es de una **asesoría**
   (`editorCtx.athleteId` seteado), debajo del contenido de cada bloque se muestra lo que dejó el atleta
   en ese bloque. `attachAthleteComments` trae `block_completions` (con `id` + embed
   `athlete:profiles!athlete_id(full_name)`) y, por cada completion, sus **`block_images`**
   (`.in('completion_id', ...)`). Sección `.athlete-comment` (fondo #0D0D0D, borde-izq dorado):
   "💬 Comentario del atleta:" + texto gris claro (si hay comentario) + **fila de miniaturas 80px**
   (`.ac-img`, URL pública `…/storage/v1/object/public/block-images/{storage_path}`) clickeables → **modal
   de imagen** `#modalBlockImg` (`openBlockImageModal`; limpia el `src` al cerrar) + "— {nombre} · {fecha}".
   La sección aparece si hay **comentario O fotos** (si el atleta subió fotos sin texto, igual se ven; si no
   hay ni comentario ni fotos, no se muestra nada). El admin NO edita nada acá. Degrada en silencio si
   `block_images` no está disponible (SELECT admin requerido en Supabase).

## Base de datos — tablas

### profiles
id uuid (FK auth.users)
full_name text
email text
phone text
role text ('admin' | 'athlete')
program text ('crossfit' | 'hybrid' | 'corredores' | 'asesoria-erika' | 'asesoria-gonza')
subscription_start date
subscription_end date
subscription_status text ('active' | 'cancelled' | 'pending')
mp_subscription_id text
last_seen_at timestamptz   ← (2026-11-16, `supabase/migrations/20261116_ultima_entrada.sql`) última vez que abrió el portal. La escribe SOLO la
  función `registrar_entrada()` (SECURITY DEFINER, solo auth.uid() con role athlete, máx. 1 vez por día AR); el alumno no puede escribirla
  directo (lista blanca). `app/dashboard.html` → `registrarEntrada()` al abrir y en `visibilitychange` (localStorage `hb_seen_<id>`).
  Admin: columna "Última entrada" en Métricas → Alumnos más activos (reemplaza a "Última actividad", que se sacó).
avatar_url text   ← ⚠️ AGREGAR en Supabase. URL pública de la foto de perfil (bucket `avatars`). NULL = usa iniciales.
custom_price numeric   ← ⚠️ AGREGAR en Supabase (2026-07-27). Precio manual por atleta. NULL = usa el de site_config. (Aún NO conectado a Métricas.)
hybrid_variant text   ← ⚠️ AGREGAR en Supabase (2026-07-27). '3' | '4'. Solo aplica si program='hybrid' (qué plan entrena; la planificación vive en program_slug 'hybrid-3'/'hybrid-4').
payment_failed_at timestamptz   ← ⚠️ AGREGAR (2026-07-28). Timestamp del 1er cobro rechazado (cobro fallido); corte a los 3 días.
shortcut_guide_seen boolean (not null default false)   ← ⚠️ AGREGAR (2026-08-04). true = ya vio el modal de "acceso directo" (videos iOS/Android); no se vuelve a mostrar.
access_from date   ← ✅ (2026-10-30). NULL = ve toda la planificación. Seteado = solo días >= esa fecha (RLS restrictive, `supabase/migrations/20261019_access_from.sql`). Lo escribe `process-payment`: alta nueva y ex alumno que vuelve → lunes de esa semana (hora AR). create-athlete no lo setea.
created_at timestamptz

### programs
id uuid
slug text
name text
description text

### planning_days
id uuid
program_slug text   ← ⚠️ Hybrid usa DOS slugs: 'hybrid-3' y 'hybrid-4' (no 'hybrid'). El resto: crossfit/corredores/asesoria-*.
date date
athlete_id uuid (FK profiles.id, nullable)  ← ⚠️ AGREGAR en Supabase. NULL = programa grupal; seteado = asesoría 1a1
published boolean not null default true   ← (2026-12-28, `supabase/migrations/20261228_planificacion_borrador.sql`) false = borrador: solo lo ve el admin
  (policies RESTRICTIVE en planning_days, planning_blocks y exercise_links). El admin crea los días nuevos en false y publica por día o por semana.
created_by uuid (FK profiles.id)
created_at timestamptz

### planning_blocks
id uuid
day_id uuid (FK planning_days.id)
title text
order int
content text
youtube_url text   ← legacy: ya NO se edita desde la UI (reemplazado por exercise_links). La columna sigue existiendo y se copia al duplicar días.
created_at timestamptz

### exercise_links   ← ✅ ejercicios linkeados por bloque (múltiples por bloque)
id uuid (default gen_random_uuid())
block_id uuid (FK planning_blocks.id, on delete cascade)
name text (not null)
youtube_url text
created_at timestamptz (default now())
RLS: admin FOR ALL vía public.get_my_role()='admin'; athlete SELECT si el bloque pertenece a su programa/asesoría.

### exercise_library   ← ✅ (2026-07-28) biblioteca reutilizable de ejercicios, COMPARTIDA entre todos los programas
id uuid (default gen_random_uuid())
name text (not null)   — único case-insensitive: unique index on lower(trim(name))
video_url text
created_at timestamptz (default now())
created_by uuid (FK profiles.id, on delete set null)   — admin que lo cargó
last_used_at timestamptz (nullable)   ← ⚠️ AGREGAR (2026-07-28 (f)). Se actualiza al elegir el ejercicio de la biblioteca (autocompletar). Se usa para el top-3 "Usados recientemente" con el buscador vacío.
rm_source_id uuid (FK exercise_library.id, nullable, on delete set null)   — Herencia de RM: si está seteado, esta variante usa el RM del base (base = rm_source_id ?? id). Un nivel.
max_type text (not null default 'weight', check in ('weight','reps','time'))   ← ⚠️ AGREGAR (2026-07-28 (i)). Tipo de máximo. Assault/Echo bike = 'reps' (calorías).
rm_tracked boolean (not null default false)   ← ⚠️ AGREGAR (2026-07-28 (i)). Se activa al usar "+ Vincular RM" sobre la base; "Mis RM" lista los que lo tienen true.
rm_unit_meters numeric (nullable)   ← ⚠️ AGREGAR (2026-07-28 (i)). Solo time: cada cuántos metros se mide el ritmo (1000, 500).
rm_unit_label text (nullable)   ← ⚠️ AGREGAR (2026-07-28 (i)). Solo time: etiqueta del ritmo ('/km', '/500m', '/1000m').
⚠️ RLS: admin FOR ALL + atleta SELECT (lee nombres/max_type/unidad para resolver las marcas) + gate restrictive is_active_athlete().
**UI editar/borrar (2026-08-13 (i); menú ⋮ en (j)):** en la lista de la biblioteca (`renderLibList`), cada fila
tiene un botón **⋮** (`.ex-lib-more`) que abre un menú popover (`#exLibMenu`, posición fixed calculada con
`getBoundingClientRect`, cierra al clickear fuera) con **Editar / Vincular RM / Borrar** (se pasó a menú para no
comer el ancho del nombre). **Editar** → `#modalLibEdit` → UPDATE simple de nombre/url, **sin cascada** (las marcas
`[[rm:...]]` viejas se corrigen a mano en el caso raro; maneja el 23505 de nombre duplicado). **Borrar** →
`deleteFromLibrary`. ⚠️ **El delete está protegido**:
como `athlete_rm.exercise_id → exercise_library.id` es **ON DELETE CASCADE**, antes de borrar se cuenta
`athlete_rm` por ese `exercise_id`; si hay ≥1 → **se BLOQUEA** (no perder historial de RM de atletas). Si es base
de variantes (`rm_source_id`) → aviso en el confirm (esa FK es set null → pierden la herencia, sin pérdida de datos).
Los chips de bloque (`exercise_links`) y las marcas son copias/texto: borrar NO los rompe.

### (ELIMINADA) block_rm_exercises   ← ❌ dropeada 2026-07-28 (i). El sistema estructurado (Series/Reps/%/RPE) se reemplazó
por **marcas `<n>% [[rm:Nombre]]` dentro de `planning_blocks.content`** (texto libre). No hay tabla; la marca se parsea
en el dashboard y se calcula contra `athlete_rm`.

### athlete_rm   ← ✅ LOG histórico de RM del atleta (muchas filas por atleta/ejercicio en el tiempo)
id uuid (default gen_random_uuid())
athlete_id uuid (FK profiles.id, on delete cascade)
exercise_id uuid (FK exercise_library.id, on delete cascade)   — ejercicio BASE (rm_source_id resuelto)
value numeric (nullable)   — kg / reps / (time: segundos de la marca)
value_distance_m numeric (nullable)   — solo time: distancia de la marca. ritmo = value × (rm_unit_meters / value_distance_m)
declined boolean (not null default false)   — true = "no tengo RM" (no genera punto numérico; se excluye del historial y del PR)
created_at timestamptz (default now())   — fecha del punto
⚠️ (2026-07-28 (j)) **es un LOG**: se **sacó el unique(athlete_id, exercise_id)**; cada guardado hace **INSERT** (no upsert).
El **valor actual** (para todo el cálculo) = fila **más reciente** por `created_at` por ejercicio. Índice `(athlete_id, exercise_id, created_at desc)`.
"Mis RM" muestra el historial expandible por ejercicio + el **PR** (weight/reps = value más alto; time = ritmo más rápido = menor value/distance).
RLS: atleta FOR ALL de lo suyo (athlete_id = auth.uid()); admin SELECT.
Cálculo: weight = value×%/100 (tope 2 dec); reps = round especial (.6 arriba / .5 abajo); time = ritmo objetivo = ritmo×100/% (proporcional).
RLS: **solo admin** FOR ALL (get_my_role()='admin'); el atleta NO la usa. Capa opcional sobre exercise_links:
se llena solo cuando el coach toca "+ Añadir a biblioteca" en el panel de ejercicios; buscar+click autocompleta
nombre/URL y sigue guardándose en `exercise_links`. ⚠️ Crear en Supabase (SQL en CONTEXTO.md 2026-07-28 (e)).

### block_completions
id uuid
athlete_id uuid (FK profiles.id)
block_id uuid (FK planning_blocks.id)
completed_at timestamptz
comment text

### subscription_events   ← (2026-11-15, finanzas etapa 0b, `supabase/migrations/20261115_finanzas_eventos.sql`)
Historial de altas y bajas. id · athlete_id (FK profiles, **on delete set null**) · program · kind (`alta` | `reactivacion` |
`baja` | `baja_anulada` | `prueba_inicio` | `prueba_convertida` | `prueba_cancelada`) · event_date (día AR) · access_until
(baja / prueba cancelada) · voided (baja anulada porque volvió antes de perder el acceso) · source (`trigger` | `reconstruccion`).
**La llena el trigger `profiles_subscription_events`** (AFTER INSERT/UPDATE de subscription_status, subscription_end,
trial_status, subscription_start; solo `role='athlete'`; nunca frena el cambio del perfil). Una prueba cancelada no es baja.
RLS: solo admin SELECT; nadie escribe desde el navegador. Antes del 2026-11-15 = reconstrucción aproximada desde `payments`.

### expenses   ← (2026-11-15, finanzas etapa 2, `supabase/migrations/20261115_gastos.sql`)
Gastos del negocio. id · month (date, **siempre día 1**) · category (`publicidad` | `otro`) · concept (1–120) · amount
(numeric > 0, ARS) · created_at · created_by (default `auth.uid()`). RLS: una policy ALL solo admin (`get_my_role()='admin'`);
anon sin permisos. La usa la vista 🧾 Gastos del admin.

### site_config   ← ✅ config editable del sitio (precios, links de pago, WhatsApp). Clave-valor.
key text (primary key)   — p.ej. price_crossfit_ars, whatsapp_erika, **mp_plan_crossfit** (id del
  preapproval_plan por programa, lo escribe `create-plans`). `mp_link_<prog>` = legacy sin uso.
  ~~announcement_active / announcement_text~~ (legacy 2026-08-04, **reemplazadas** por la tabla `announcements` el 2026-08-04 (c); las claves viejas quedan huérfanas/sin uso).

### announcements   ← ✅ (2026-08-04 (c)) anuncios del dashboard atleta (varios a la vez, por programa o todos)
id uuid (default gen_random_uuid())
message text (not null)
program text (nullable)   — null / 'all' = todos; o slug: crossfit/hybrid/corredores/asesoria-erika/asesoria-gonza
active boolean (not null default true)
created_at timestamptz (default now())
RLS: admin FOR ALL (get_my_role()='admin'); atleta SELECT solo activos que le apliquen (active AND (program null/'all' OR program = su profiles.program)). Se muestran apilados como primeros bloques de Inicio. ⚠️ Crear en Supabase.
value text (not null)
updated_at timestamptz (default now())
RLS: admin FOR ALL (get_my_role()='admin'); **público SELECT** (las landing lo leen sin auth).
Se edita desde admin → Configuración (upsert). ⚠️ Crear en Supabase (SQL en CONTEXTO.md).

### community_posts
id uuid
program_slug text
author_id uuid (FK profiles.id)
content text
created_at timestamptz

### community_comments
id uuid
post_id uuid (FK community_posts.id)
author_id uuid (FK profiles.id)
content text
created_at timestamptz

### block_images   ← ✅ imágenes adjuntas al comentario de un bloque (portal atleta)
id uuid (default gen_random_uuid())
completion_id uuid (FK block_completions.id)
athlete_id uuid (FK profiles.id)
storage_path text   — path en el bucket **`block-images`**: `{athlete_id}/{block_id}/{filename}`
created_at timestamptz
Bucket Storage **`block-images`** (público). Máx 5 por bloque. Ya creada en Supabase (según el usuario).
⚠️ Requiere policies de Storage/tabla para que el atleta suba/borre las suyas (ver CONTEXTO.md).

### community_images   ← ✅ imágenes de un post de comunidad
id uuid (default gen_random_uuid())
post_id uuid (FK community_posts.id)
author_id uuid (FK profiles.id)
storage_path text   — path en el bucket **`community-images`**: `{author_id}/{post_id}/{filename}`
created_at timestamptz
Bucket Storage **`community-images`** (público). Máx 5 por post. Ya creada en Supabase (según el usuario).
⚠️ Requiere policies de Storage/tabla para que el atleta suba las suyas (ver CONTEXTO.md).

### post_likes   ← ✅ likes de posts de comunidad (toggle por atleta)
id uuid (default gen_random_uuid())
post_id uuid (FK community_posts.id, on delete cascade)
athlete_id uuid (FK profiles.id, on delete cascade)
created_at timestamptz (default now())
unique(post_id, athlete_id)
RLS: atleta FOR ALL de sus likes (athlete_id = auth.uid()); todos SELECT. ⚠️ Crear en Supabase (SQL en CONTEXTO.md).

### messages
id uuid
from_id uuid (FK profiles.id)
to_id uuid (FK profiles.id, **nullable** — el chat usa `channel`, ya no `to_id`)
channel text   ← ⚠️ AGREGAR en Supabase. Chat grupal: slug del programa ('crossfit'…). Chat privado asesoría: 'dm_' + athlete_id
content text
read boolean default false
created_at timestamptz
⚠️ Habilitar **Realtime** en la tabla `messages` (Supabase → Database → Replication) para que el chat
en vivo funcione. Ver policies RLS nuevas en CONTEXTO.md.

### notifications   ← ✅ notificaciones en tiempo real (campana en dashboard atleta + admin)
id uuid (default gen_random_uuid())
user_id uuid (FK profiles.id, on delete cascade)   — destinatario
type text (not null)   — 'message' | 'planning' | 'like' | 'comment' | 'new_athlete'
title text (not null)
body text
read boolean (default false)
link text   — hash de destino: '#mensajes' | '#programa' | '#comunidad' | '#alumnos'
created_at timestamptz (default now())
RLS: usuario SELECT/UPDATE de las suyas (auth.uid()=user_id); INSERT admin (get_my_role()='admin')
**y** "sistema" (WITH CHECK true → cualquiera autenticado puede crear notifs para otro usuario, necesario
para que el atleta avise al admin/autor). ⚠️ Crear tabla + habilitar **Realtime** (SQL en CONTEXTO.md).

### pending_subscriptions   ← ✅ datos del atleta capturados ANTES de pagar (checkout de programas grupales)
id uuid (default gen_random_uuid())
full_name text (not null)
email text (not null)
phone text
program text (not null)   — 'crossfit' | 'hybrid' | 'corredores' (= external_reference en MP)
created_at timestamptz (default now())
utm_source / utm_medium / utm_campaign / utm_content text (nullable, 2026-10-11)
contacted_at timestamptz (null = sin contactar) · contact_note text   ← 2026-10-15, `supabase/leads.sql`
RLS: **INSERT público** (WITH CHECK true → la landing es sin login) + SELECT y UPDATE **solo admin**
(`get_my_role()='admin'`). El `service_role` de la Edge Function `process-payment` la lee/borra (bypassa RLS).
La vista **🎯 Leads** del admin (`#view-leads`) la lista para hacer seguimiento.
sales_ref text (nullable, 'V' + 3 a 8 dígitos, 2026-11-26, `supabase/migrations/20261126_ventas_ref.sql`): código del chat de
WhatsApp del bot de ventas (`?ref=V123` en el link). Lo carga la landing (o `start-trial` en la prueba). Al borrarse el pending
(alta en `process-payment`, `confirm-trial` o `trial-admin`, siempre después de crear o reactivar el perfil), el trigger
`guardar_ref_venta` lo copia a **`sales_refs`** si hay un único perfil de alumno con ese mail; si falla, solo avisa y no frena nada.

referred_by text (nullable, 2026-12-28, `supabase/migrations/20261228_referidos.sql`): quién recomendó HBrox, slug de `ambassadors` o
`instagram` / `erika` / `gonza` / `otro`. Al usarse el formulario en un alta, el trigger `guardar_referido` lo copia a `referrals`.

### ambassadors / referrals   ← (2026-12-28, `supabase/migrations/20261228_referidos.sql`) referidos de HBrox, etapa 1
`ambassadors`: display_name · slug (único, link `hbrox.html?ref=slug`) · instagram · active. Solo admin; la página usa `embajadores_activos()`
(slug y nombre de los activos). `referrals`: athlete_id (único, set null) · program · referred_by · ambassador_id · mp_subscription_id ·
started_on. Solo lectura del admin; la escribe el trigger, la primera recomendación gana. Cobros: unir por `payments.athlete_id`.
Si se toca el formulario de HBrox, `process-payment` o `confirm-payment`, correr `supabase/tests/referidos.sim.mjs`.

### ebook_orders   ← (2026-12-02, `supabase/migrations/20261202_ebook_orders.sql`) ventas del ebook "12 semanas en casa"
Una fila por formulario de `12-semanas.html` (`ebook-checkout` la crea `pending`, `ebook-webhook` la pasa a `paid` y manda el mail).
RLS: solo admin lee; las funciones usan la clave de servicio. La vista **📘 Ebook** del admin (`#view-ebook`, 2026-12-09) muestra
ventas, recaudado, sin pagar, conversión, mails con problema, ventas por origen (UTM) y la lista de órdenes, por período.
⚠️ **Va aparte de HB:** no suma en Finanzas, Pagos ni Métricas (no se mezcla con `payments`).

### sales_refs   ← (2026-11-26, `supabase/migrations/20261126_ventas_ref.sql`) ventas que vinieron del bot de WhatsApp
athlete_id (cascade) · ref · program · kind ('alta' | 'prueba') · linked_at · linked_day (día AR). Única por alumno+ref+tipo+día.
Solo el admin la lee; nadie la escribe desde el navegador (solo el trigger). El bot la consulta con
**`ventas_por_ref(p_clave, p_desde, p_hasta)`** (SECURITY DEFINER, solo POST): filas { ref, programa, fecha, tipo } con tipo
alta / prueba / cobro (cada cobro de MP en `payments` de ese alumno desde el día del código, incluido el primero). Rango de hasta
93 días. La clave se guarda hasheada en `sales_ref_keys` (sin acceso desde afuera).

### push_subscriptions   ← ✅ (2026-08-13) suscripciones Web Push por dispositivo/navegador (notificaciones al celular)
id uuid (default gen_random_uuid())
user_id uuid (not null, FK profiles.id on delete cascade)   — dueño de la suscripción (atleta o admin)
endpoint text (not null, **unique**)   — URL del push service (FCM/APNs/…). El unique habilita el upsert onConflict.
p256dh text (not null)   — clave pública del navegador (de PushSubscription.toJSON().keys)
auth text (not null)     — secreto de auth (idem)
user_agent text
created_at timestamptz (default now())
RLS: **cada usuario gestiona SOLO lo suyo** (`for all using auth.uid()=user_id with check auth.uid()=user_id`).
La Edge Function `send-push` (service_role) las lee para enviar (bypassa RLS). El front hace `upsert(onConflict:'endpoint')`.

## Notificaciones PUSH al celular (Web Push — PWA) ← ✅ Fase 1 (Android); iOS = Fase 2
Push del navegador/celular cuando llega un **mensaje de chat** (a atleta o admin), incluso con la app cerrada.
- **PWA:** `manifest.webmanifest` (raíz, `display:standalone`, íconos = `logo.png`) + `sw.js` (raíz, scope `/`,
  **solo push, SIN cache de fetch**: maneja `push` → `showNotification` y `notificationclick` → enfoca/abre la URL).
  Registro del SW + metas `apple-mobile-web-app-capable`/manifest link en `dashboard.html` y `admin/index.html`.
- **Cadena de envío:** `notify()` inserta fila en `notifications` → **trigger SQL en `public.notifications`** →
  `net.http_post()` (pg_net) a la Edge Function **`send-push`** → lee `push_subscriptions` del `record.user_id` →
  manda el Web Push cifrado. ⚠️ El **Database Webhook nativo de Supabase fallaba** (bug del schema
  `supabase_functions`), así que el trigger se creó **a mano por SQL** (función + trigger + `net.http_post`).
- **`send-push`** (`supabase/functions/send-push/index.ts`, `verify_jwt` OFF): **tolera 2 formatos de body** —
  el sobre del webhook nativo `{type:'INSERT', record:{…}}` **y** la **fila cruda** (`to_jsonb(NEW)`) del trigger
  manual (`record = payload.record ?? payload`; con el sobre además exige `type='INSERT'` para no re-enviar en
  UPDATE/DELETE). Filtra `type='message'`, arma la URL según rol (atleta→`/app/dashboard.html`,
  admin→`/admin/index.html`) + `link`, cifra con **Web Crypto** (VAPID **JWT ES256** + **aes128gcm** RFC 8291/8188,
  sin librería), borra endpoints muertos (404/410). ⚠️ **Ojo:** devuelve **200 igual** en los no-op (`skipped` si
  el body no matchea o no es 'message'; `sent:0` si el envío falla) → un 200 NO garantiza que se envió el push.
- **VAPID:** pública en `site_config.vapid_public_key` (la lee el front **y** send-push); privada + subject en
  **Secrets** `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT`. (`SUPABASE_URL`/`SERVICE_ROLE_KEY` como las otras funciones.)
- **UI de permiso:** **banner de 1ª vez** (dismiss por dispositivo con `localStorage.hb_push_dismissed`) + **toggle
  en Perfil** ("🔔 Notificaciones"). `enablePush()` → `Notification.requestPermission()` → `pushManager.subscribe`
  (con la pública de site_config) → `upsert` en `push_subscriptions`. ✅ **atleta** (`dashboard.html`, `user_id=
  ATHLETE.id`): banner + toggle en Perfil (con **aviso iOS** que remite a la card "📲 Acceso directo", 2026-08-13 (g)).
  ✅ **admin** (`admin/index.html`, `user_id=CURRENT_ADMIN_ID`, 2026-08-13 (k)): botón "Activar notificaciones" en
  **Configuración** (`#cfgPushBtn`, mismo módulo `pushSupported/getVapidPublic/enablePush/updatePushUI`) + aviso iOS;
  sin banner. ⚠️ **Requisito clave (2026-08-13 (k)):** para que la notif del admin exista, `getAdminIds()` de
  `dashboard.html` se arregló para leer de **`coach_directory`** (la RLS del atleta no deja leer `profiles` de
  admins → antes devolvía `[]` y el admin NUNCA recibía notif/push de mensajes; ahora sí).
- **iOS (Fase 2):** Web Push **solo** funciona si la PWA está **instalada en la pantalla de inicio** y se abre
  desde ahí (en pestaña de Safari la Push API no existe). Android (Chrome): completo, en navegador y PWA.
- **Estado (2026-08-13):** ✅ **push end-to-end, probado en real en Android Y iPhone; UI de atleta Y admin hechas**
  (Fase 1 y 2 cerradas en lo funcional). `send-push` deployado. Requiere que `coach_directory` + `athlete_directory`
  existan en la base (DDL ya corrido según el usuario).

## Sistema de notificaciones (campana 🔔 — `app/dashboard.html` + `admin/index.html`)
Idéntico en ambos portales. **Campana en la topbar** (dashboard: entre nombre y avatar; admin: junto al
"Hola, [nombre] 👋") con **badge rojo** de no leídas (oculto si 0). Click → **dropdown** (320px, máx 400px
con scroll, `#1A1A1A`/borde `#333`/`border-radius:12px`, cierra al clickear fuera): header con "Marcar todas
como leídas", lista de notifs (ícono por tipo + título + body + fecha relativa; **no leída con fondo `#222`**),
y "No tenés notificaciones nuevas" si está vacía. Click en una notif → marca leída (`UPDATE read=true`) +
navega a su `link` (`showView`). **Íconos:** message 💬 · planning 📅 · like 👍 · comment 💬 · new_athlete 👤.
- **Carga**: `loadNotifs()` (SELECT de las 30 últimas del usuario) + `subscribeNotifs()` en `init()`.
- **Realtime**: `sb.channel('notifs_'+uid).on(INSERT, filter user_id=eq.uid)` → `prependNotif` (dedupe por id,
  incrementa badge con animación). La tabla degrada en silencio si no existe (dropdown vacío, sin romper).
- **Helper `notify(userIds, {type,title,body,link})`**: inserta una fila por destinatario (no lanza).
- **Cuándo se crean** (5 disparadores):
  1. **message** — atleta envía chat → notif para **todos los admins** (`getAdminIds`); admin envía chat →
     notif para el/los atleta(s) del canal (`notifyChannelAthletes`: `dm_<id>` → ese atleta; slug grupal →
     todos los `athlete` del programa). title "Nuevo mensaje de [nombre]", body 60 chars, link `#mensajes`.
  2. **planning** (solo atleta) — al entrar a "Mi programa" (`maybeNotifyTodayPlanning`), si hoy tiene sesión
     con bloques y no se avisó hoy (dedupe consultando la propia tabla por `type='planning'` + `created_at>=hoy`)
     → notif para el atleta. title "¡Tenés sesión para hoy!", body "…[N] bloques…", link `#programa`.
  3. **like** — al dar 👍 a un post ajeno → notif para el autor. body 40 chars del post, link `#comunidad`.
  4. **comment** — al comentar un post ajeno → notif para el autor. body 60 chars, link `#comunidad`.
  5. **new_athlete** (solo admins) — al crear atleta OK (`create-athlete`) → notif para **todos los admins**.
     body "[nombre] se unió a [programa]", link `#alumnos`.
- **Badge del tab/item "Mensajes"** (`app/dashboard.html` 2026-08-13; `admin/index.html` 2026-08-13 (k)): globito
  rojo con contador sobre el tab Mensajes (atleta, `.tab-badge`) / el item Mensajes del sidebar (admin, `.nav-badge`
  a la derecha del item) cuando hay mensajes sin leer. **Misma fuente que la campanita** (`NOTIFS` no leídas de
  `type='message'` → siempre sincronizados). `updateMsgTabBadge()` se llama junto a cada `updateNotifBadge()`
  (load/realtime/marcar). **Al entrar a Mensajes** (`enterMensajes` atleta / `loadMensajes` admin)
  `markMessageNotifsRead()` marca leídas las notifs de mensaje (memoria + `UPDATE notifications set read=true where
  type='message'`) → limpia el badge **Y** la parte de mensajes de la campanita. Si llega un push mientras ya está
  en Mensajes, se marca leído al toque. **El del admin depende del fix de `getAdminIds`→`coach_directory`** (sin él,
  la notif de mensaje del admin nunca se creaba).

## Roles
- admin → acceso total
- athlete → acceso solo a su programa

## Flujo de alta de atleta (programas grupales — redirige al checkout del PLAN de MP)
⚠️ **Historia**: (1) antes se redirigía a un link fijo del plan no-code → no quedaba asociado a la app
`684615023666257` → MP nunca disparaba el webhook. (2) Se probó crear la suscripción por API
(`POST /preapproval`) pero **exige `card_token_id`** (tokenizar tarjeta en el front con MP.js). (3) **Enfoque
final (Opción B, 2026-07-25)**: redirigir al **checkout del PLAN** (`.../subscriptions/checkout?
preapproval_plan_id=<ID>`); MP crea ahí la suscripción asociada al plan (→ a la app → dispara el webhook) y
el atleta pone email + tarjeta directo en MP. ⚠️ Los planes **NO tienen `external_reference` seteado**, así
que `process-payment` **identifica el programa mapeando el `preapproval_plan_id` de la suscripción contra
`site_config`** (`mp_plan_<program>`); `external_reference` queda solo como respaldo/validación (2026-07-26).
1. En la landing de programa (`crossfit/hybrid/fuerza-corredores.html`) el atleta toca **"Suscribirme —
   $XX.000 ARS"** → abre un **modal** (`#payModal`) que pide nombre (req), email (req) y teléfono (opc).
   "Continuar al pago →" valida, hace **INSERT en `pending_subscriptions`** (`full_name, email, phone,
   program`) y luego **invoca la Edge Function `create-subscription`** (`sb.functions.invoke`, body
   `{ program, email }`). Esa function **NO llama a la API de MP**: lee el `preapproval_plan_id` del programa
   de `site_config` y devuelve el **`init_point`** del checkout del plan; la landing **redirige ahí**. Si
   falla → error en el modal (no redirige). (El botón PayPal sigue yendo directo a su link, sin modal.)
2. MP cobra y manda el **webhook** a la Edge Function **`process-payment`** (el `program` se resuelve del
   `preapproval_plan_id` de la suscripción vía `site_config`).
3. Con `status='authorized'`, la function **busca en `pending_subscriptions`** el registro más reciente de
   ese `program` (`ORDER BY created_at DESC LIMIT 1`), usa `email/full_name/phone` para **crear el usuario**
   (invite `inviteUserByEmail` con `redirectTo` a `https://hbperformance.fit/app/set-password.html` + insert
   en `profiles`) o reactivar si ya existía, y luego **borra** ese registro de `pending_subscriptions`.
4. El back_url de MP lleva a **`pago-exitoso.html`** (raíz): ✅ "¡Gracias por suscribirte!" + aviso de que
   llegará el email para activar la cuenta + botón "Volver al inicio →". Estilo de la landing.
5. El atleta recibe el email → `set-password.html` → crea contraseña → `dashboard.html` con su programa.

**Edge Functions del pago** (código versionado en `supabase/functions/` — NO se auto-deployan, se
despliegan a mano en Supabase):
- **`create-plans`** (uso único): crea los 3 `preapproval_plan` por API con el precio ARS de `site_config`
  (mensual) y guarda los IDs en `site_config` (`mp_plan_crossfit`/`_hybrid`/`_corredores`). Correr 1 vez.
- **`create-subscription`** (pública, `verify_jwt` OFF): body `{ program }` → lee `mp_plan_<program>` de
  `site_config` y devuelve `{ ok, init_point }` = `.../subscriptions/checkout?preapproval_plan_id=<ID>`.
  **NO llama a la API de MP ni usa MP_ACCESS_TOKEN** (Opción B). Si en site_config estuviera el init_point
  completo lo usa; si es solo el id, reconstruye la URL.
- **`process-payment`** (webhook): parseo robusto (subscription_preapproval / subscription_authorized_payment
  / IPN); resuelve la preapproval correcta y hace el alta como en el paso 3. **Identifica el `program`
  mapeando el `preapproval_plan_id` de la suscripción contra `site_config`** (`mp_plan_<program>`, helper
  `resolveProgram`); `external_reference` es respaldo/validación. Si no puede determinar el programa → 422
  (no crea nada; antes caía a un fallback peligroso a 'crossfit', eliminado 2026-07-26).
  **Matching del pending (2026-08-13 (n)):** primario por **email del pagador** (payerEmail, del pago de MP);
  fallback **por recencia SOLO si los pendings del programa creados en los últimos 15 min son de UN único email**
  (1 pending, o varios del **mismo** email = alguien que reintentó el pago y llenó el modal 2 veces → usa el más
  reciente; desde 2026-10-15). Si hay **emails distintos** → ambiguo → no adivina, cae a manual (no cruzar datos
  entre compradores casi simultáneos). Al terminar el alta **borra TODOS los pendings de ese email+programa**
  (no solo el matcheado), para que un duplicado no quede colgado. **Anti-falso-positivo
  de webhook duplicado:** si no hay pending pero **YA existe un profile con ese `mp_subscription_id` (o el email del
  pagador)** → **skip silencioso** (`already_provisioned`), NO "ALTA MANUAL REQUERIDA" (los `preapproval updated`
  redundantes de MP entran a la rama authorized con el pending ya borrado y antes tiraban falso positivo).
  **Mail de reactivación (Resend):** ahora incluye una línea de aviso de **spam** (el mail de un alta NUEVA es el
  **invite de Supabase Auth**, cuyo texto/aviso de spam se edita en el dashboard → Auth → Email Templates → Invite).
  **Registro de pagos (2026-09-10):** cada cobro aprobado se inserta en `payments` (bruto + neto real de
  `/v1/payments/{id}`, `paid_at` en hora AR, `mp_payment_id` UNIQUE idempotente, try/catch no bloqueante).
  **Ningún cobro aprobado sin registrar (2026-11-01):** el registro ya no depende del camino del aviso. Con cobro aprobado
  y perfil identificado (por suscripción, incluso si el perfil apareció mientras se procesaba, o por mail del pagador, sin
  revincular: log `SUSCRIPCION SIN VINCULAR`) se registra. Falla de MP o del guardado → 5xx para que MP reintente; cobro en
  proceso → 503. Sin perfil identificable o suscripción vinculada a 2 perfiles → log `COBRO SIN REGISTRAR` (no se adivina).
  El 1er cobro queda `alta_nueva` aunque entre por la rama de renovación. Gracia y corte no cambiaron. Antes de cada deploy:
  `node supabase/tests/process-payment-pagos.sim.mjs` y `node supabase/tests/process-payment.sim.mjs`.
  **Registro de avisos `mp_webhook_log` (2026-11-13):** una fila por aviso procesado (fecha, tipo, acción, id del recurso,
  suscripción, id del pago, estado del cobro, de la cuota y de la suscripción, respuesta HTTP, `result` y `reason`). `result`:
  `registrado` / `ya_estaba` / `cobro_sin_registrar` / `saltado` / `error`. Sin mails ni nombres (el motivo se limpia de
  mails). La escribe un envoltorio de `Deno.serve` después de procesar: no cambia la respuesta a MP y si falla solo se
  loguea. `registerMpPayment` anota el resultado vía `WEBHOOK_CTX` (WeakMap por cliente de Supabase, uno por aviso). Lectura
  solo admin (RLS `get_my_role()='admin'`), escritura solo service_role. SQL: `supabase/migrations/20261113_mp_webhook_log.sql`
  (+ `_ROLLBACK`). Sin vista en el admin: se consulta en el SQL Editor.
  **Segunda vía por avisos `payment` + búsqueda en cuotas sin cobro (2026-11-26, ⏳ sin deploy):** MP a veces avisa el
  pago (`payment`) antes de asociarlo a la cuota, y las cuotas llegan `scheduled` sin `payment.status`; antes eso terminaba
  en `already_provisioned` (o `no-preapproval-in-authorized-payment`) con 200 y el cobro se perdía.
  · `handlePaymentNotice`: GET `/v1/payments/{id}`; solo `approved`; id de suscripción de `subscriptionIdFromPayment`
    (`point_of_interaction.transaction_data.subscription_id`, respaldo `metadata` — ⚠️ sin confirmar con un aviso real);
    perfil único por `mp_subscription_id` → `registerMpPayment`. Sin perfil y pago de hace < 30 min → 503 (en un alta el
    pago puede llegar antes del perfil); más viejo → 200 saltado. Dos perfiles → `cobro_sin_registrar`. Pendiente o en
    proceso → 200 sin registrar (MP vuelve a avisar). Falla de MP → 502; de la base → 500.
  · `registerMissingSubscriptionCharges`: cuota de suscripción vinculada sin cobro → `/authorized_payments/search?preapproval_id`
    → cobros `approved` de los últimos 10 días que no estén en `payments` → se registran. Si no aparece ninguno y la cuota
    ya venció (`debit_date`) → 503 para que MP vuelva a avisar. Falla de la búsqueda → 502.
  · `hasManualTwin`: antes de registrar por estas dos vías, si hay una carga manual sin `mp_payment_id` del mismo alumno,
    mismo monto, ±5 días → no registra (`cobro_sin_registrar`, motivo "posible duplicado de una carga manual").
  · Tipo: primer cobro de una prueba (`in_trial` / `charge_rejected`) = `alta_nueva`; si no, `mpChargeType`.
  · `mpGet`: reintento interno (400 ms y 1200 ms) ante red, 5xx, 429 o 404 en cuota, suscripción y pago.
  · `mp_webhook_log`: `registrado_por_pago` / `registrado_por_busqueda`; los 503 pedidos a propósito quedan `saltado`
    ("reintento pedido"). SQL `supabase/migrations/20261126_mp_webhook_log_resultados.sql` (+ `_ROLLBACK`), antes del deploy.
  · Sin altas ni cambios de estado, vencimientos, gracia, acceso ni prueba. Simulación: `process-payment-pagos.sim.mjs`.
  **Anti-suscripciones-duplicadas (2026-09-11):** en la rama `existingProfile`, si el perfil ya tenía OTRA
  `mp_subscription_id` guardada (distinta a la nueva), se cancela la vieja en MP (`PUT /preapproval/{viejo}
  status:cancelled`) antes de pisarla — try/catch, no bloquea el alta. NO busca por email; solo cubre subs
  viejas ya vinculadas en `profiles` (una huérfana con `mp_subscription_id=NULL` se cancela a mano en MP).
⚠️ Secretos en Supabase (nunca hardcodeados): `MP_ACCESS_TOKEN` (lo usan `create-plans` y `process-payment`,
NO `create-subscription`), `SUPABASE_URL`, `SERVICE_ROLE_KEY`.
⚠️ Las claves `mp_link_<prog>` de `site_config` quedaron **legacy/sin uso** (ya no se redirige a ellas).

## Flujo de cancelación
1. El atleta toca "Cancelar suscripción" en Perfil → Edge Function **`cancel-subscription`** (lo identifica
   por su JWT) → **PUT `status:cancelled`** a MP + `UPDATE profiles` (`subscription_status='cancelled'`,
   `subscription_end` = `next_payment_date`).
2. El atleta **mantiene acceso hasta `subscription_end`** (el período ya pagado). La UI muestra
   "Cancelada. Seguís con acceso hasta el <fecha>".
3. ✅ **Corte de acceso al vencer `subscription_end` (hecho 2026-07-27)**: guard en `init()` de
   `dashboard.html` — si el atleta está `cancelled` y `subscription_end < hoy`, en vez del dashboard ve la
   pantalla `#expiredScreen` "Tu suscripción venció" + "Volver a suscribirme". (El caso activo o
   cancelado-dentro-del-período no se toca.)
4. (Alternativa server-side) Si MP manda el webhook `subscription_preapproval` con status cancelled,
   `process-payment` también pone `subscription_status='cancelled'` por `mp_subscription_id`. **Desde la etapa 0a de
   finanzas (2026-11-15, código local hasta el deploy)** además carga `subscription_end` a quien no la tenga
   (`cancelledAccessEnd`: `next_payment_date` → último cobro de MP + 1 mes → ciclos desde `subscription_start` → hoy);
   una fecha ya cargada no se pisa; si falla leer o guardar responde 500. Simulación: `process-payment-bajas.sim.mjs`.
5. **"Dar de baja" en el admin (2026-11-15, código local hasta el deploy):** modal `#modalBaja` con fecha de fin de acceso. Si el
   alumno tiene `mp_subscription_id` y no está `in_trial`, la casilla "Cancelar también en Mercado Pago" viene tildada → 2ª
   confirmación → Edge Function **`admin-cancel-subscription`** (Verify JWT ON, solo admin; body `{ athlete_id, subscription_end }`):
   GET + PUT `cancelled` en MP solo si no lo está, y **recién después** `cancelled` + la fecha. Si MP falla, no toca el perfil.
   Sin la casilla, o manuales: el UPDATE directo de siempre. Simulación: `admin-cancel-subscription.sim.mjs`.

## Identidad visual
Misma que la landing:
- Fondo: #0A0A0A · Cards: #1A1A1A · Acento: #F5A800
- Inter (cuerpo) + Playfair Display cursiva (acentos)

## Reglas técnicas
- Mobile-first, totalmente responsive
- RLS activo en todas las tablas
- Atleta solo ve datos de su programa
- Admin ve todo
- supabase.js siempre primero en los scripts
- **Favicon**: todas las páginas HTML (landing, sub-páginas, `app/*`, `admin/*`) llevan en el `<head>`,
  justo después del `<meta viewport>`, `<link rel="icon" type="image/png" href="/logo.png">` +
  `<link rel="apple-touch-icon" href="/logo.png">`. Usa `logo.png` de la raíz con path **absoluto**
  (`/logo.png`) → funciona desde cualquier subcarpeta en producción (`hbperformance.fit/logo.png`).

## Cómo trabajar
1. Leer CONTEXTO.md para estado actual
2. Respetar identidad visual de la landing
3. Actualizar CONTEXTO.md al finalizar cada tarea
