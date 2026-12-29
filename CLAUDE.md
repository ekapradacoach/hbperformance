# CLAUDE.md — Guía del proyecto HB Performance

> **Para Claude:** Al **iniciar** cada sesión, leé este archivo y `CONTEXTO.md` antes de tocar nada.
> Al **finalizar** cada tarea, actualizá `CONTEXTO.md` con lo que se hizo (fecha, cambio, decisiones).

## Qué es el proyecto
Landing page de **HB Performance** — gimnasio de entrenamiento híbrido + coaching online.
Sitio estático, **sin frameworks ni dependencias** (HTML + CSS + JS puro). Todo en `index.html`
con CSS y JS embebidos. Funciona offline salvo las fuentes de Google Fonts.

**WhatsApp oficial: +54 9 11 5957-4043 (wa.me/5491159574043)**

## Archivos
```
HB Performance/
├── index.html                ← landing principal (hero, programas, asesorías, testimonios)
├── hbrox.html                ← sub-página programa HBrox (ex CrossFit; slug interno `crossfit`) ✅
├── crossfit.html             ← solo redirige a hbrox.html conservando utm_* y ref (links viejos)
├── hybrid.html               ← sub-página programa Hybrid Evolution ✅
├── fuerza-corredores.html    ← sub-página programa Fuerza para Corredores ✅
├── asesoria-erika.html       ← página asesoría Erika Prada ✅
├── asesoria-gonza.html       ← página asesoría Gonza Gonda ✅
├── pago-exitoso.html         ← ✅ landing de "gracias" post-pago (back-URL de MP)
├── 12-semanas.html / 12-semanas-gracias.html ← venta del ebook de Eka Prada (ver sección "Ebook")
├── logo.jpg                  ← logo original (fondo negro)
├── logo.png                  ← lockup completo transparente (usado en footer)
├── logo-hb.png / logo-perf.png ← partes del logo para el navbar horizontal
├── images/                   ← img1.jpg … img8.jpg (slideshow hero) + coach-erika.png / coach-gonza.png
├── CLAUDE.md                 ← este archivo (guía + reglas de trabajo)
└── CONTEXTO.md               ← bitácora: registro cronológico de cambios y decisiones
```
Todas las sub-páginas ✅ creadas (programas + asesorías).

### Páginas de asesorías (asesoria-erika / asesoria-gonza)
Mismo navbar/footer/estilo. Estructura: **hero con foto del coach a pantalla** (`.coach-hero-bg`
cover + `.coach-hero-overlay` gradiente) + back-link "← Volver" + badge + "Asesoría *personalizada*"
+ subtítulo → intro → **Especialidades: acordeón de 3** (uno abierto a la vez, `max-height` animado,
ícono "+"→"×") → **Qué incluye** (lista emojis) → **nota `.asesoria-nota`** ("Las asesorías son
personalizadas. El valor se coordina directamente con tu coach.") → **CTA WhatsApp** (`btn-filled`).
⚠️ **Ya NO hay precio ni botones de pago** (MP/PayPal): se eliminó la sección de precio (2026-07-23);
solo queda la nota y el CTA de WhatsApp. (Las reglas CSS `.price-box` quedaron sin uso, inofensivas.)
- Links WhatsApp con mensaje pre-cargado: Erika `wa.me/5491159574043` · Gonza `wa.me/5491122895924`.
- Fotos hero: `coach-erika.png` (bg-position `center 18%`) · `coach-gonza.png` (`center 8%`).

### Sub-páginas de programas (crossfit / hybrid / fuerza-corredores)
Mismo navbar/footer/estilo que `index.html`. Estructura: hero corto (back-link "← Volver a
programas" + badge + título con acento + subtítulo) → layout 2 columnas (izq: 2 placeholders
"foto programa" 4:3 · der: descripción, listas con check dorado, caja de la plataforma/portal, caja de precio) →
banda CTA "¿Tenés dudas? Escribinos" (`#whatsapp`).
- **WhatsApp flotante** (`.wa-float`, `#waFloat`, fijo abajo-derecha, "💬 ¿Dudas? Escribinos"): href desde
  `whatsapp_erika` de `site_config` (no hardcodeado). Se agregó 2026-07-27 (además del CTA del help-band).
- ⚠️ **Footer sin aviso WodUp**: el `.notice-box` del footer se eliminó de las 3 landing (2026-07-27), igual
  que en index.html. La sección `.wodup-box` del cuerpo **sí** sigue, pero su título pasó a
  **"La plataforma — Tu portal de entrenamiento"** (2026-07-27) y ya no menciona WodUp/iOS/Android ni "la app".
- **Aviso de demora del mail** (2026-07-27): línea `.pay-note` en el `#payModal` ("el mail tarda hasta 5 min,
  revisar spam"); mismo aviso + botón WhatsApp en `pago-exitoso.html`.
- **Detección de typos en el email del modal** (2026-10-26): al salir del campo y al tocar "Continuar al pago",
  `emailTypoSuggestion()` corrige dominios (`gmial/gmai/hotmial/yahooo/outlok…` → gmail/hotmail/yahoo/outlook) y
  terminaciones (`.con/.coom/.cmo/.comm…` → `.com`, también `.con.ar`) y muestra `#paySuggest` "¿Quisiste decir …?"
  con "Sí, corregir" (reemplaza el valor) / "No, está bien" (sigue sin bloquear). Mientras haya sugerencia sin
  responder NO se avanza al pago. Mismo bloque en las 3 landings. Los emails mal cargados se corrigen desde admin →
  "✏️ Editar email" (ver `app/CLAUDE.md`).
- **Precio con DOS botones**: MP `btn-filled` "Suscribirme — $XX.000 ARS" (`#btn-mp`) +
  PayPal `btn-outline` "Subscribe — USD XX" (`#btn-paypal`). Lado a lado; apilados en ≤600px.
  ⚠️ Desde **2026-07-24** el botón de MP **ya NO va directo a MP**: abre un **modal** (`#payModal`,
  "Completá tus datos para continuar": nombre/email/teléfono) → INSERT en `pending_subscriptions`
  (`program` = crossfit/hybrid/corredores) → recién ahí redirige al `mp_link_<prog>` de `site_config`.
  El botón PayPal sí sigue yendo directo. Tras pagar, MP debería volver a **`pago-exitoso.html`** (raíz):
  ✅ "¡Gracias por suscribirte!" + aviso del email de activación + botón "Volver al inicio →". El flujo
  completo (webhook → `process-payment` busca el pending → crea el user → set-password) está en `app/CLAUDE.md`.
- Montos: crossfit 45.000/USD40 · hybrid 45.000/USD40 · corredores 40.000/USD35.
- `hybrid.html` tiene sección **"Elegí tu plan"** con 2 cards (`.level-card`): "Plan 3 días + 1
  corrida" y "Plan 4 días + 1 corrida".
- **Fotos** (2 por página, `.prog-media img` 4:3, `object-fit:cover`, bordes redondeados):
  crossfit `cross-1/2.jpg` · hybrid `hybrid-1.PNG` + `hybrid-2.JPEG` · corredores `corredores-1/2.JPEG`.
  ⚠️ `cross-2.jpg` = 21 MB → optimizar cuando el usuario confirme. (`hybrid-1.JPEG` fue eliminada;
  ahora es `hybrid-1.PNG`, liviana.)

### Cards de programas en index.html — imagen de portada única `.card-cover`
Cada card usa **una sola imagen de portada** (`images/card-crossfit.png` · `card-hybrid.png` ·
`card-corredores.png`, 1200×675 = 16:9). `.program-card .card-cover`: `aspect-ratio 16/9;
object-fit:cover; object-position:center`. Bordes redondeados arriba vía `overflow:hidden` del card;
glow dorado en `.program-card:hover`.
- **Mobile ≤768px:** cards compactas → `.card-cover` `height:200px` (aspect auto), `card-body`
  padding `18px 20px`, h3 1.5rem, gap grid 20px.
- (Histórico: antes había un componente `.split-photo` de 2 fotos con diagonal dorada + encuadre por
  cara con `background-size/position`; se reemplazó por la portada única. Las fotos sueltas
  `cross-*`/`hybrid-*`/`corredores-*` quedan solo en las sub-páginas de programa.)
- Placeholders de pago/contacto pendientes de enlazar (`#mp-*`, `#paypal-*`, `#whatsapp`).

## Identidad visual (NO cambiar sin pedido explícito)
Definida en `:root` como CSS custom properties.
- Fondo dominante: `#0A0A0A` · Cards/secciones: `#1A1A1A` · Footer: `#0D0D0D`
- Acento dorado: `#F5A800` (CTAs, bordes, highlights)
- Texto: `#FFFFFF` primario, `#AAAAAA` secundario · Placeholders: `#2A2A2A` / `#666666`

## Tipografía (sistema actual — definitivo según feedback del usuario)
- **Títulos:** `Inter` bold (700/800), **caja normal** (NO mayúsculas, NO condensada),
  `letter-spacing: -1px`. Look "sans sólido y apretado".
- **Palabras de acento:** `Playfair Display` **cursiva** dorada, inline dentro del título
  (clase `.accent`). Ej: "Entrená con *propósito*".
- **Cuerpo:** `Inter` 400–600.
- Referencia que le gusta al usuario: hero de HBLab (sans bold + acento serif cursiva inline + badge pill).
- ❌ Descartadas por feedback: Barlow Condensed, Oswald/condensadas, títulos en mayúsculas grandes.

## Estructura de la página (index.html)
Navbar fija → Hero (slideshow) → Programas (`#programas`) → Asesorías (`#asesorias`)
→ Testimonios (`#testimonios`) → Footer.
La sección "Quiénes Somos" (`#nosotros`) **fue eliminada** (negocio a distancia).

### Navbar — botón "Ingresar"
A la derecha de los links (Programas | Asesorías | Testimonios), como último `<li>` del `.nav-links`
(`li.nav-login`), un botón **"Ingresar"** (`a.btn-ingresar`) que apunta a `app/login.html` (portal).
Estilo: borde dorado `#F5A800`, fondo transparente, texto dorado; **hover** → fondo dorado + texto negro.
Desktop: separado del resto con un divisor a la izquierda (`border-left` + `padding-left`). Mobile (≤768px):
sin divisor, aparece **centrado como último item** del menú hamburguesa desplegable. Al estar dentro de
`#navLinks`, el JS existente ya le cierra el menú al clickear.

### Testimonios — muro de capturas (`.testi-wall`)
Muro tipo mampostería con 8 capturas reales `images/testimonio-1.JPEG`…`8.JPEG` (proporciones
variadas). CSS `column-count` **3 desktop / 2 ≤768px / 1 ≤480px**, `column-gap 20px`. `.testi-card`:
`#1A1A1A`, `border-radius 12px`, sin padding, `break-inside:avoid`; img `width:100%; height:auto`.
Hover: `scale(1.02)` + borde dorado + glow. Fade-in en el contenedor (no por card, para no chocar con
el hover-transform). Se muestran **4** y un botón **"Ver más"** (`#testiToggle`) togglea `.expanded`
en el muro para revelar las 4 restantes (`.testi-more`), cambiando a "Ver menos".

## Reglas técnicas
- Mobile-first, totalmente responsive. `scroll-behavior: smooth`.
- Animaciones fade-in con `IntersectionObserver` (clase `.fade-in` → `.visible`).
- Imágenes placeholder: div gris `#2A2A2A` con label `#666666`.
- HTML5 semántico (`header`, `main`, `section`, `footer`, `nav`).
- Respetar `prefers-reduced-motion` en animaciones del hero.
- Logo: **imágenes reales** (dorado). Navbar = lockup horizontal `logo-hb.png` + `logo-perf.png`;
  footer = `logo.png` completo. Fallback automático a texto "HB *Performance*" si faltan los archivos.

## Tracking — Meta Pixel (2026-08-13)
- **Pixel base** (id `1008115118926012`) en el `<head>` (justo tras `<meta viewport>`) de las **7 páginas
  públicas**: `index`, `crossfit`, `hybrid`, `fuerza-corredores`, `asesoria-erika`, `asesoria-gonza`,
  `pago-exitoso`. Dispara `PageView`. **NO** va en `app/` ni `admin/` (no son públicas).
- **Evento `Purchase`** (solo `pago-exitoso.html`): las 3 landings grupales, antes del redirect a MP en
  `submitPay()`, guardan en **`localStorage.hb_purchase`** `{program, value (ARS de `#precio-ars`), currency}`.
  `pago-exitoso` lo lee → `fbq('track','Purchase',{value,currency:'ARS'})` con el **monto real** → borra el
  `localStorage` + flag `sessionStorage.hb_purchase_fired` (dedupe: no duplica en refresh). **Fallback:** si no
  hay stash (otro dispositivo / limpiado), dispara `Purchase` **sin value** (cuenta la conversión igual).
  `localStorage` sobrevive el ida/vuelta a MP (es por-origen `hbperformance.fit`).
- **Eventos de embudo** (2026-10-11, solo en las 3 landings grupales `crossfit`/`hybrid`/`fuerza-corredores`):
  helpers `hbTrack(ev, params)` (envuelve `fbq` en try/catch, nunca rompe el pago) y `hbPrice()` (lee `#precio-ars`).
  - `ViewContent` al cargar (`content_name`, `content_ids:[PAY_PROGRAM]`, `content_type:'product'`).
  - `InitiateCheckout` en `openPayModal()` (con `value` ARS + `currency`).
  - `Lead` en `submitPay()` cuando el insert en `pending_subscriptions` salió OK (antes de ir a MP).
  - `SubscribedButtonClick` lo genera Meta automáticamente (no es nuestro).
- **UTMs** (2026-10-11): `HB_UTM` toma `utm_source/medium/campaign/content` de la URL (máx. 100 car.), los guarda en
  `sessionStorage.hb_utm` y los manda en el INSERT de `pending_subscriptions` (columnas text nullable, ya creadas en
  Supabase). Si el insert con UTMs falla → **reintenta sin UTMs** (nunca bloquea un pago).
  Convención: DMs `?utm_source=instagram&utm_medium=dm&utm_campaign=<programa>`; ads
  `utm_source=instagram&utm_medium=paid&utm_campaign=<nombre>&utm_content=<creativo>`.
- **Seguimiento de leads** (2026-10-15): admin → **🎯 Leads** lista `pending_subscriptions` (quienes completaron el
  modal y no pagaron) con días, origen UTM, botón WhatsApp, check "Contactado" (`contacted_at`) y nota
  (`contact_note`). Columnas + policies admin en `supabase/leads.sql`. Detalle en `app/CLAUDE.md`.
- ⚠️ **Repo público**: no escribir nombres/datos de alumnos o leads en CLAUDE.md / CONTEXTO.md.
- ⚠️ Limitación conocida: el pixel del navegador **pierde compras** con ad-blockers / Safari ITP. Mejora futura:
  **Conversions API server-side** desde `process-payment` (no implementado). Por ahora, versión estándar.

## Pagos de MP — registro y diagnóstico (2026-11-13)
- **Deployado** `process-payment` con la versión de c4ae58a: arreglo A (790066a, ningún cobro aprobado identificado
  sin registrar) + registro de avisos. Verify JWT en OFF. Detalle del flujo en `app/CLAUDE.md`.
- **`mp_webhook_log`** (SQL `supabase/migrations/20261113_mp_webhook_log.sql`, ya corrido): una fila por aviso de MP con
  fecha, tipo, acción, ids de suscripción y pago, estados (cobro, cuota, suscripción), respuesta a MP y resultado
  (`registrado` / `ya_estaba` / `cobro_sin_registrar` / `saltado` / `error`). Sin mails ni nombres. Solo admin la lee.
  Se consulta en el SQL Editor:
  `select received_at, event_type, preapproval_id, payment_id, charge_status, invoice_status, http_status, result, reason from mp_webhook_log order by received_at desc limit 50;`
- **Si un cobro no aparece en Pagos:** revisar `mp_webhook_log` y los logs de `process-payment` dentro de las 24 horas
  (los logs de Supabase duran ~1 día).
- ⚠️ Hay **18 pagos cargados a mano sin `mp_payment_id`** (cargas viejas de suscripción MP): cualquier sincronización
  con MP tiene que marcarlos como posibles duplicados.
- **Botón "Sincronizar con MP": propuesto, no construido.** Diseño y pendientes en `CONTEXTO.md` (2026-11-13 (b)).
- **Segunda vía y búsqueda (2026-11-26, en el repo, ⏳ SIN deploy):** los avisos `payment` registran el cobro aprobado de
  una suscripción vinculada a un solo perfil (`registrado_por_pago`); una cuota de suscripción vinculada que llega sin
  cobro busca en MP los cobros aprobados recientes que falten (`registrado_por_busqueda`); reintento interno corto en las
  consultas a MP. Nunca da altas ni toca estado, vencimientos, gracia ni acceso. Antes de registrar por estas vías se
  descarta una carga manual sin `mp_payment_id` del mismo alumno y monto en ±5 días (posible duplicado). Deploy: primero
  `supabase/migrations/20261126_mp_webhook_log_resultados.sql`, después `process-payment`. Detalle en `app/CLAUDE.md`.
- ⚠️ En la bitácora y el repo, los casos de pagos se nombran por letra y fecha: sin nombres, mails, ids de suscripción
  ni números de operación.

## Ventas del bot de WhatsApp — código `ref` (2026-11-26, ✅ deployado 2026-11-26)
- El bot de ventas (otro repo) manda el link de pago con **`ref=V123`** (V + 3 a 8 dígitos; se pasa a mayúscula, otro formato se
  descarta). Las 3 landings grupales y `prueba.html` lo leen (bloque `HB-REF`, se recuerda en `sessionStorage.hb_ref` durante la
  visita) y lo guardan en `pending_subscriptions.sales_ref` (`hbInsertPending`, bloque `HB-REF-INSERT`: si falla con el código
  reintenta sin él, y después sin UTMs; nunca bloquea un pago). En la prueba lo guarda `start-trial` aparte del alta del pending.
- Al darse el alta, un trigger en la base lo pasa a `sales_refs`. **No toca `process-payment`.** Detalle en `app/CLAUDE.md`.
- Consulta del bot: `POST https://frjlafrgdcbomdnentbe.supabase.co/rest/v1/rpc/ventas_por_ref` con headers `apikey` (la clave
  pública anon de `supabase.js`) y `Content-Type: application/json`, cuerpo `{"p_clave":"…","p_desde":"AAAA-MM-DD","p_hasta":"AAAA-MM-DD"}`.
  Devuelve solo `ref, programa, fecha, tipo`. La clave del bot NO va en el repo (se crea con el SQL comentado al final de la migración).
- Pruebas: `supabase/tests/ventas-ref.sql.sim.mjs` (PGlite), `landing-ref.sim.mjs` y `start-trial.sim.mjs`.
- ✅ **Deployado (Erika, 2026-11-26):** SQL corrido, clave del bot creada (guardada solo en la carpeta del bot, nunca en el repo) y
  `start-trial` redeployado con verify JWT en OFF. El bot ya agrega `&ref=V###` a los links.

## Ebook "12 semanas en casa" — venta única (2026-12-02, ✅ deployado 2026-12-09)
- Producto de **Eka Prada Coach** (PDF de Canva), **$15.000 ARS**, cobra la cuenta de MP de HB. Landing `12-semanas.html` y back-URL
  `12-semanas-gracias.html`, con el estilo del ebook (rojo `#fa5246`, azul `#0a1726`, fondo `#faf7f2`), **no** el de HB.
- Flujo: formulario → `ebook-checkout` (orden en `ebook_orders` + preferencia de Checkout Pro, `external_reference` = id de la orden) →
  MP → `ebook-webhook` (consulta el pago en MP, marca la orden pagada una vez y manda por Resend el PDF de Storage `ebooks/12-semanas-en-casa.pdf`
  + el link del grupo). **No toca `process-payment`.** El precio está en la función y en la landing: cambiar los dos.
- El link del grupo de WhatsApp es el secreto `EBOOK_GROUP_URL`: no va en el repo ni en páginas públicas.
- Antes de deployar las funciones del ebook, correr `supabase/tests/ebook.sim.mjs`.

## HBrox = `crossfit` (2026-12-22)
- El programa que se ve como **HBrox** es `crossfit` por dentro (slug, `mp_plan_crossfit`, `price_crossfit_ars`). La página es `hbrox.html`; `crossfit.html` solo redirige: no borrarla. No renombrar el slug.
- Preventa 28/12/2026 al 2/1/2027 al 50%: la calcula `hbrox.html` (bloque `HBROX-PREVENTA`) y Erika cambia el monto en MP. No bajar `price_crossfit_ars`. Pasos: `supabase/checks/hbrox_lanzamiento.md`.

## Referidos de HBrox (2026-12-28, etapa 1)
- `hbrox.html?ref=slug` = embajador (`ambassadors`, bloque `HB-REFERIDO`); `?ref=V123` = bot de WhatsApp (`HB-REF`). No mezclarlos. Detalle y etapas 2 y 3 en `CONTEXTO.md` (2026-12-28 (e)); prueba: `supabase/tests/referidos.sim.mjs`.

## Compra reconocida al volver de MP — `confirm-payment` (2026-12-28)
- `pago-exitoso.html` → `confirm-payment` (Verify JWT OFF) → anota la suscripción en el formulario → `process-payment` da el alta. No depende del mail de la cuenta de MP.
- Un mail = un programa: comprar otro programa con el mismo mail pasa el perfil al nuevo.
- Si se toca `confirm-payment` o `process-payment`, correr también `supabase/tests/confirm-payment.sim.mjs`.

## Cómo trabajar
1. Leé `CONTEXTO.md` para el estado actual.
2. Hacé el cambio pedido respetando colores y tipografía salvo indicación contraria.
3. Probá mentalmente responsive + que no rompa otras secciones.
4. Actualizá `CONTEXTO.md` (entrada nueva con fecha y resumen).
5. Si tocás `process-payment`, corré antes del deploy `supabase/tests/process-payment-pagos.sim.mjs`, `process-payment.sim.mjs`,
   `process-payment-bajas.sim.mjs` y `process-payment-etapa6.sim.mjs`.
6. Si tocás los cálculos del tablero 💹 Finanzas (bloque `FIN-CALC` de `admin/index.html`), corré `supabase/tests/finanzas-tablero.sim.mjs`.
