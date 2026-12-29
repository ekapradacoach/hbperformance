# CONTEXTO.md — Bitácora HB Performance

Registro cronológico de lo que se va haciendo. Entrada nueva arriba o abajo según prefieras
(acá se agrega al final). Cada entrada: fecha, qué se hizo, decisiones/feedback.

---

## Estado actual (resumen rápido)
- **`index.html`** completo y funcional: navbar, hero con slideshow, nosotros, programas (3),
  asesorías (2 coaches), testimonios (3), footer.
- **Tipografía definitiva:** Inter bold (títulos, caja normal) + Playfair Display cursiva (acentos)
  + Inter (cuerpo). Ver `CLAUDE.md`.
- **Hero:** slideshow parallax con crossfade de 8 fotos (`images/img1.jpg` … `img8.jpg`).
  El **orden de aparición = el número del archivo** (el usuario reordena renombrando).
- **Pendiente:** crear sub-páginas enlazadas; reemplazar logo de texto por `logo.png`;
  optimizar peso de imágenes del hero.

---

## Bitácora

### 2026-06-12 — Creación inicial de la landing
- Se creó `index.html` completo según brief: navbar fija + hamburguesa móvil, hero full-viewport,
  secciones nosotros / programas / asesorías / testimonios, footer con aviso WodUp.
- Paleta en `:root` (negro `#0A0A0A` + dorado `#F5A800`). Placeholders grises para imágenes.
- Fade-in con IntersectionObserver, smooth scroll, responsive mobile-first.
- Fuente inicial: Barlow Condensed (títulos) + Inter (cuerpo).

### 2026-06-12 — Iteración de tipografía (varios pasos por feedback)
- ❌ Barlow Condensed no gustó.
- Probado Inter mayúsculas → "textos grandes no quedaban bien".
- Probado Oswald (condensada) → tampoco.
- El "Entrenate con" blanco grande llamaba demasiado la atención.
- ✅ **Decisión final** (a partir de referencia visual del hero de HBLab que envió el usuario):
  - Títulos: **Inter bold, caja normal**, `letter-spacing: -1px`.
  - Acentos: **Playfair Display cursiva** dorada, inline (clase `.accent`).
  - Cuerpo: Inter.
  - Hero rediseñado: **badge pill** arriba ("• Entrenamiento híbrido & coaching online")
    + título "Entrená con *propósito*" (propósito en cursiva dorada inline).
  - Se removió el logo gigante del hero y el antetítulo gris.

### 2026-06-12 — Slideshow parallax en el hero + archivos de registro
- Se reemplazó el fondo de líneas diagonales del hero por un **slideshow de fotos**:
  - 8 imágenes `images/hero-1.jpg` … `hero-8.jpg`, crossfade cada 5s (opacity 1.2s).
  - Overlay oscuro `rgba(0,0,0,0.52)` para legibilidad del texto.
  - **Parallax** en scroll a 0.3x (transform en el contenedor, con `requestAnimationFrame`).
  - **Ken Burns** (zoom 100%→105% en 10s) sobre la slide activa.
  - `object-fit: cover`; `object-position: top center` en impares (hero-1/3/5/7) y
    `center center` en pares (hero-2/4/6/8) para no cortar caras.
  - Sin flechas/dots/controles. Precarga de las 8 imágenes. Respeta `prefers-reduced-motion`.
  - z-index: slideshow 0, overlay 1, contenido 2. Se conservó todo el contenido del hero.
- Se **renombraron** las 8 imágenes existentes en `images/` a `hero-1..8.jpg`.
  - ⚠️ `hero-8.jpg` es en realidad un PNG de ~9.6 MB → conviene optimizar/convertir a JPG.
- Se crearon **`CLAUDE.md`** (guía + reglas) y **`CONTEXTO.md`** (esta bitácora).

### 2026-06-12 — Optimización de imágenes del hero
- Se optimizaron las 8 imágenes con PIL (Python): `convert('RGB')`, `exif_transpose`,
  resize a máx 1920px de ancho, JPEG `quality=82`, `optimize`, `progressive`.
- **`hero-8.jpg`**: de ~9.4 MB (era PNG) a **255 KB**. ✅ Problema de peso resuelto.
- Las demás quedaron entre 115–160 KB. Total del slideshow ahora ~1.1 MB (antes ~10.6 MB).
- Dimensiones resultantes: varias son verticales (853×1280 / 1170×1560 / 1170×2532) → confirma
  que la regla `object-position: top center` en impares ayuda a no cortar caras.

### 2026-06-12 — Calidad de imágenes + esquema de nombres img1..img8
- **Problema detectado:** la optimización anterior se guardó ENCIMA de los originales →
  se perdió detalle (sobre todo el ex `hero-8`). Aprendizaje: **no volver a sobrescribir
  originales**; trabajar sobre copias.
- El usuario volvió a cargar las imágenes en `images/` con el esquema **`img1`…`img8`**
  (decidió manejar el orden renombrando los archivos él mismo → nº de archivo = orden).
- Estado de las fuentes:
  - `img1.jpg`: 4000×2666, 716 KB (alta resolución, se ve nítida). Se unificó extensión a `.jpg`.
  - `img2`–`img8`: baja resolución de origen (853×1280 a 1170×2080). A pantalla completa el
    navegador las agranda → algo borrosas. **Limitación del original**, no de compresión.
- **Decisión:** NO re-comprimir img2–img8 (re-guardar solo agrega pérdida); se dejan en su
  calidad nativa. Para mejorarlas hace falta un original de mayor resolución.
- Se actualizó el markup del slideshow a `img1.jpg`…`img8.jpg`. `object-position`:
  `center` para `img1` (horizontal) y `top center` para `img2`–`img8` (verticales).
- **Regla a futuro:** para reordenar, el usuario renombra los archivos `imgN.jpg`
  (N = posición). El código siempre apunta a `img1`…`img8`.

### 2026-06-12 — Reconocimiento facial para encuadre del hero
- Se usó **OpenCV (Haar cascades:** frontal_default + frontal_alt2 + profileface) para detectar
  caras en cada imagen y calcular el **centroide ponderado por área** → punto focal en %.
- Resultado aplicado como `object-position` inline por imagen (reemplaza las clases pos-top/center):
  - img1 `22% 64%` · img2 `50% 30%`* · img3 `63% 33%` · img4 `56% 64%`
  - img5 `47% 56%` · img6 `50% 30%`* · img7 `50% 20%` · img8 `37% 40%`
  - (*) img2 e img6 sin detección → encuadre seguro centrado-arriba por defecto.
- Si alguna cara queda mal, se ajusta a mano el `object-position` de esa `<img>` (X% horizontal,
  Y% vertical; menor Y = más arriba).

### 2026-06-12 — Reencuadre verificado (desktop + mobile)
- La detección Haar metió falsos positivos → encuadres malos en varias. Se reemplazó por
  **revisión visual**: contact sheet de las 8 fotos + **simulación del recorte real** (object-fit
  cover) para contenedor desktop (~16:9) y mobile (~390×844), iterando hasta que la cara entre.
- **Clave entendida:** el eje que se recorta cambia según el dispositivo.
  - Desktop (ancho) → recorta vertical → manda el **Y%**.
  - Mobile (alto/angosto) → recorta horizontal → manda el **X%**.
  - Por eso cada imagen necesita X% (mobile) **e** Y% (desktop) bien puestos.
- Valores finales aplicados (verificados en ambos):
  img1 `45% 40%` · img2 `55% 26%` · img3 `68% 50%` · img4 `48% 35%` ·
  img5 `45% 28%` · img6 `58% 38%` · img7 `52% 26%` · img8 `50% 26%`.
- En mobile todas se ven bien; en desktop se bajó el Y% de img2/5/7/8 para que no corte la cabeza.

### 2026-06-12 — Preview en celular (verificación real)
- Se agregó `.claude/launch.json` (servidor estático `python -m http.server 5500`) para previsualizar.
- Se verificó el hero en viewport mobile **375×812** con capturas reales de las 8 slides:
  todas ocupan pantalla completa y mantienen a la persona/cara dentro del cuadro. ✅
- Detalle técnico encontrado: el screenshot del preview se cacheaba; se fuerza repaint con
  `window.scrollTo(0,1);scrollTo(0,0)` antes de capturar.
- El usuario aprobó el resultado del hero. **Pendiente:** reemplazar fotos por versiones de
  mayor resolución (Gemini) y luego recalcular `object-position`.

### 2026-06-12 — Logo real (código preparado)
- Navbar y footer ahora usan `<img class="logo-img" src="logo.png">` con **fallback automático**
  al texto "HB *Performance*" vía `onerror` (si el archivo no existe, no queda roto).
- CSS: `.logo-img` alto 38px (navbar) y `.logo-img--footer` 52px, ancho proporcional.
- **PENDIENTE del usuario:** dejar el archivo `logo.png` en la **raíz** del proyecto
  (junto a `index.html`). Ideal: PNG con fondo transparente, alto ≥ 200px.

### 2026-06-12 — Logo integrado (resuelto)
- El usuario subió **`logo.jpg`** (1254×1254, lockup dorado "HB PERFORMANCE" sobre fondo negro).
- Con PIL se generó **`logo.png`**: alpha = max(R,G,B) por pixel (negro→transparente,
  dorado→opaco), recortado al bounding box + 4% de padding. Resultado 1246×1180 (ratio ~1.06).
- Integrado en navbar (`.logo-img` 54px) y footer (`.logo-img--footer` 110px), centrado,
  transparente sobre fondo oscuro. Verificado en preview desktop. ✅
- Como es un lockup casi cuadrado, a alturas chicas "PERFORMANCE" se vuelve ilegible →
  por eso navbar a 54px (no 38). Originales: `logo.jpg` (fuente) + `logo.png` (el que usa la web).
- Fallback al texto sigue activo por si falta el archivo.

### 2026-06-12 — Repaso completo en celular (375×812)
- Se revisaron TODAS las secciones en mobile con capturas reales: hero, menú hamburguesa
  (abre/cierra OK), quiénes somos, programas, asesorías, testimonios (scroll horizontal OK), footer.
- **Resultado: nada roto, todo responsive y bien apilado.** ✅
- Único "pendiente visual": los placeholders grises (fotos de secciones, coaches, avatares) →
  es a propósito, hasta cargar imágenes reales.

### 2026-06-12 — Logo horizontal en navbar (más grande)
- Feedback: el lockup cuadrado se veía chico en la navbar.
- Con PIL se separó `logo.png` en **`logo-hb.png`** (la "HB", 779×485) y **`logo-perf.png`**
  (la palabra PERFORMANCE, 1152×175), detectando el hueco entre ambos por filas de alpha.
- Navbar ahora usa un **lockup horizontal** (`.logo-lockup`, flex): `.logo-hb` a 48px de alto +
  `.logo-perf` a 20px al lado. Más grande y legible. Verificado en desktop y mobile. ✅
- Footer sigue con el lockup completo `logo.png` a 110px (ahí se ve bien grande).
- Archivos de logo en raíz: `logo.jpg` (original), `logo.png` (lockup completo, footer),
  `logo-hb.png` + `logo-perf.png` (navbar). Fallback a texto si faltan.

### 2026-06-12 — "Quiénes somos": animación en vez de fotos (modelo a distancia)
- Decisión: el negocio vende **planes a distancia**, así que NO van fotos del gym físico.
  El usuario pidió una **animación divertida pero profesional de gente entrenando**.
- Se reemplazó la grilla 2×2 de placeholders por una **animación CSS/SVG pura** (`.nosotros-visual`):
  - Silueta de atleta en dorado haciendo **jumping jacks** (grupos `<line>` rotando desde las
    articulaciones con `transform-box: view-box` + `transform-origin` en píxeles del viewBox).
  - Fondo: grilla técnica con máscara radial + 2 **anillos de pulso** (`nvPulse`).
  - **Línea de ECG** (`stroke-dashoffset`) que viaja, y **chips flotantes** Ciencia/Método/Propósito.
  - Respeta `prefers-reduced-motion`. Verificado en desktop y mobile. ✅
- Sin librerías. Pendiente: feedback del usuario / posible variedad de ejercicios.

### 2026-06-12 — Sub-páginas de programas creadas (crossfit / hybrid / fuerza-corredores)
- Se crearon **3 páginas HTML** de detalle de programa, reusando el estilo real del `index.html`
  (colores, fuentes Inter+Playfair, navbar con logo horizontal, footer, botones, fade-in).
  - `crossfit.html` — "CrossFit *Program*" · $45.000/mes (+ USD 40 PayPal exterior) · CTA `#mp-crossfit`.
  - `hybrid.html` — "Hybrid *Evolution*" · incluye cards de **Niveles** (Inicial/Avanzado) y
    "Qué necesitás" · $45.000/mes · CTA `#mp-hybrid`.
  - `fuerza-corredores.html` — "Fuerza para *corredores*" · $40.000/mes · CTA `#mp-corredores`.
- Estructura común: hero corto (badge + título con acento Playfair + subtítulo) con **back-link**
  "← Volver a programas"; layout 2 columnas (izq: 2 placeholders 4:3 "foto programa" sticky en
  desktop / der: descripción + listas con **check dorado** + caja WodUp + caja de precio + CTA
  principal); banda de CTA secundario "¿Tenés dudas? Escribinos" → `#whatsapp`.
- Navbar de las sub-páginas: logo → `index.html`; links → `index.html#programas|#asesorias|#testimonios`.
- Las cards de programas del `index.html` **ya linkeaban** a estos archivos (no hubo que tocar el index).
- Placeholders de precio/CTA: `#mp-*` (Mercado Pago), `#whatsapp` (contacto). Falta enlazar los reales.
- Verificado: las 3 cargan sin errores de consola y con todo el contenido. (Las capturas del
  Browser pane estaban timeouteando, se validó por texto/consola.)
- ⚠️ Tono: directo/motivador estilo Hybrid Evolution. Plataforma = WodUp (iOS + navegador Android).

### 2026-06-12 — Doble botón de pago (MP + PayPal) en las 3 sub-páginas
- En la caja de precio de `crossfit.html`, `hybrid.html` y `fuerza-corredores.html` se reemplazó
  el CTA único por **dos botones lado a lado**:
  - **Botón 1 (Mercado Pago, ARS)** — estilo primario `btn btn-filled` (dorado):
    "Suscribirme — $XX.000 ARS" → `#mp-[programa]`.
  - **Botón 2 (PayPal, USD)** — estilo secundario `btn btn-outline` (borde): "Subscribe — USD XX"
    → `#paypal-[programa]`.
  - Valores: crossfit $45.000/USD 40 · hybrid $45.000/USD 40 · corredores $40.000/USD 35.
- CSS: `.prog-cta` pasó a `display:flex; gap:14px` con `.btn { flex:1 }`; en **≤600px** se apilan
  (`flex-direction:column`). Se unificó el `price-note` a "Suscripción mensual — Mercado Pago (ARS)
  o PayPal (exterior)."
- Verificado por texto en las 3: ambos botones y montos correctos. Placeholders `#mp-*` / `#paypal-*`
  siguen pendientes de enlazar a los links reales.

### 2026-07-18 — Fotos reales en las sub-páginas de programas
- Se reemplazaron los 2 placeholders grises de cada sub-página por `<img>` reales:
  - crossfit: `images/cross-1.jpg` (top center) + `images/cross-2.jpg` (center center).
  - hybrid: `images/hybrid-1.JPEG` (top center) + `images/hybrid-2.JPEG` (center center).
  - corredores: `images/corredores-1.JPEG` (top center) + `images/corredores-2.JPEG` (center center).
- CSS nuevo `.prog-media img`: `width:100%; aspect-ratio:4/3; object-fit:cover; border-radius:8px`.
  Mantiene el diseño responsive (columna sticky en desktop, apilado en ≤900px).
- Se renombró `corredores-2.jpeg` → `corredores-2.JPEG` (unificar extensión; evita link roto en
  hosting case-sensitive).
- Verificado: las 6 imágenes cargan (loaded=true) con su `object-position` correcto.
- ⚠️ **Peso**: `cross-2.jpg` = 21 MB (3723×5584) y `hybrid-1.JPEG` = 12,8 MB (4000×6000) son
  demasiado pesadas para web → conviene optimizar/redimensionar (pendiente OK del usuario para no
  pisar originales).

### 2026-07-18 — Reencuadre de fotos en fuerza-corredores
- Feedback: quedaban descentradas. El `top center` de corredores-1 mostraba casi todo cielo y
  cortaba a la corredora (la persona está en la mitad-baja de la foto).
- Se simuló el recorte 4:3 con varios valores y se ajustó el `object-position`:
  - `corredores-1.JPEG` → **`center 82%`** (cuerpo entero + cabeza, mínimo cielo).
  - `corredores-2.JPEG` → **`center 35%`** (cara con aire arriba, torso y dorsal visibles).

### 2026-07-18 — Hybrid: 1ª foto "alejada" (fondo borroso)
- Feedback: `hybrid-1.JPEG` (4000×6000, plano medio) quedaba con mucho zoom en 4:3 con `cover`.
- Como es muy vertical, para "alejar" hay que mostrarla entera → nuevo patrón **`.prog-photo-fit`**:
  wrapper 4:3 con la misma imagen de fondo **borrosa** (`::before` con `blur(22px) brightness(.5)`,
  `scale(1.15)`) + la foto encima con `object-fit: contain`. Se ve la persona completa, más chica,
  y el cuadro se rellena sin barras negras.
- Solo se aplicó a hybrid-1; hybrid-2 sigue con `cover center center`.
- Patrón reutilizable para cualquier foto vertical que quede muy zoomeada en un cuadro 4:3.

### 2026-07-21 — Fix botón coach en mobile (index)
- En mobile el botón "Quiero esta asesoría →" de las coach-cards partía la flecha a una 2ª línea.
- Fix: `.coach-card .btn` a **todo el ancho** cuando las cards se apilan (≤900px) y en ≤480px
  `font-size:.9rem`, `letter-spacing:.5px`, `padding:14px 12px`, `white-space:nowrap`.
- Verificado a 400px: ambos botones en 1 línea, sin overflow.

### 2026-07-23 — Botón "Ingresar" en el navbar (acceso al portal)
- Se agregó un botón **"Ingresar"** a la derecha de los links del navbar (Programas | Asesorías |
  Testimonios), como último `<li class="nav-login">` dentro de `#navLinks`, que apunta a **`app/login.html`**.
- Estilo `a.btn-ingresar`: borde dorado `#F5A800`, fondo transparente, texto dorado, uppercase (fuente
  display); **hover** → fondo dorado + texto negro `#0A0A0A`.
- **Desktop:** separado del resto de los links por un divisor a la izquierda (`.nav-login`
  `border-left:1px solid rgba(255,255,255,.14)` + `padding-left:28px`).
- **Mobile (≤768px):** sin divisor; el `.nav-login` va centrado como **último item** del menú hamburguesa
  (padding vertical + border-top como los demás items; botón con más padding para el tap). Al estar dentro
  de `#navLinks`, el JS existente (`navLinks.querySelectorAll('a')`) ya le cierra el menú al clickear.
- **Verificado** en el Browser pane por DOM/CSS computado (las capturas timeouteaban por el slideshow del
  hero, como siempre): existe, texto "Ingresar", href `app/login.html`, es el último item; **desktop** (1280)
  → hamburguesa oculta, divisor 1px + padding 28px, borde 2px dorado, bg transparente; **mobile** (375) →
  menú abre, botón centrado (`justify-content:center`), sin divisor, borde dorado, padding 12px 34px;
  regla `:hover` = bg `var(--accent)` + color `#0A0A0A`. Sin errores de consola.

### 2026-07-23 — Footer sin aviso de WodUp
- Se **eliminó** el bloque `.notice-box` del footer de `index.html` (el aviso "📱 Nuestros programas se
  gestionan a través de WodUp… app.wodup.com"), **sin reemplazo**. El footer queda: logo → redes → copyright.
- La caja WodUp de las **sub-páginas de programa** (crossfit/hybrid/fuerza-corredores) NO se tocó — sigue ahí.
- La regla CSS `.notice-box` quedó sin usar (inofensiva); `index.html` parsea OK (`new Function`).

### 2026-07-24 — Checkout con datos previos + página de éxito post-pago
- En `crossfit.html` / `hybrid.html` / `fuerza-corredores.html`, el botón MP "Suscribirme — $XX.000 ARS"
  (`#btn-mp`) **ya NO va directo a Mercado Pago**: ahora abre un **modal** (`#payModal`) que pide nombre,
  email (requeridos) y teléfono (opcional). "Continuar al pago →" valida → **INSERT en
  `pending_subscriptions`** (`full_name, email, phone, program`) → redirige al `mp_link_<prog>` de
  `site_config`. El botón PayPal sigue yendo directo. Modal con CSS propio (`.pay-modal`), estilo landing.
- Nuevo **`pago-exitoso.html`** (raíz): ✅ "¡Gracias por suscribirte!" + aviso del email de activación +
  "revisá spam" + botón "Volver al inicio →" (`index.html`). Centrado, fondo `#0A0A0A`, dorado, favicon.
- La Edge Function `process-payment` (en Supabase, NO en el repo) la actualiza el usuario para buscar el
  `pending_subscriptions` por `program`, crear/activar el user y borrar el pending. Detalle en `app/CLAUDE.md`.
- ⚠️ Pendiente en Supabase: tabla `pending_subscriptions` + policy INSERT público (SQL en `app/CONTEXTO.md`)
  + actualizar `process-payment` + back-URL de MP → `pago-exitoso.html`. Verificado por harness (sin errores).

### 2026-07-23 — Páginas de asesoría sin precio
- En `asesoria-erika.html` y `asesoria-gonza.html` se **eliminó la sección de precio** (`.price-box` con
  "USD 150 / mes" + notas de PayPal/Mercado Pago + eyebrow "Precio"). Se reemplazó por una nota simple
  `.asesoria-nota`: "Las asesorías son personalizadas. El valor se coordina directamente con tu coach."
- Se **mantuvo el botón de WhatsApp** (`.coach-cta`, con el número y mensaje pre-cargado de cada coach).
- Las reglas CSS `.price-box` quedaron sin uso (inofensivas). El valor de la asesoría se coordina 1‑a‑1.

### 2026-07-20 — Páginas de asesorías creadas (erika / gonza)
- Se crearon **`asesoria-erika.html`** y **`asesoria-gonza.html`** con el estilo del sitio (navbar,
  footer, fuentes, botones, fade-in). Con esto **todas las sub-páginas están listas**.
- Estructura: **hero con foto del coach a pantalla** (`coach-erika.png` / `coach-gonza.png` como
  `.coach-hero-bg` cover + `.coach-hero-overlay` gradiente oscuro) con back-link "← Volver", badge,
  título "Asesoría *personalizada*" y subtítulo → intro breve → **Especialidades (acordeón de 3)** →
  **Qué incluye** (lista con emojis dorados) → **Precio** (USD 150/mes + subtexto ARS/PayPal-MP +
  aclaración tipo de cambio) → **CTA WhatsApp** (`btn-filled` ancho).
- **Acordeón:** `.acc-item`/`.acc-header`/`.acc-body`; abre/cierra con `max-height` (JS setea
  `scrollHeight`), **uno abierto a la vez**, ícono "+" que rota a "×". Verificado.
- Links CTA (WhatsApp con mensaje pre-cargado): Erika `wa.me/5491159574043`, Gonza `wa.me/5491122895924`.
- Los botones "Quiero esta asesoría" del index **ya linkeaban** a estas páginas (no hubo que tocar el index).
- ⚠️ Las fotos de coach son recortes verticales con fondo transparente; como hero a pantalla completa
  (cover) se ven a lo ancho con overlay. Erika queda bien con `cover` (`center 18%`).
- **Fix Gonza:** su foto es más alta/angosta (ratio 0.5) → con `cover` se le cortaba la cabeza.
  Se cambió a **`background-size: auto 85%; background-position: center 55%`** (muestra la figura
  entera sobre el fondo oscuro, cara despejada, con aire arriba del navbar). Simulado en Python antes
  de aplicar. En desktop se ve como retrato centrado (más angosto) — aceptable por el look oscuro.

### 2026-07-20 — Testimonios: botón "Ver más"
- Se muestran las **primeras 4** capturas; las 4 restantes (`.testi-more`) ocultas con
  `.testi-wall:not(.expanded) .testi-more { display:none }`.
- Botón `#testiToggle` (`.btn-outline`, en `.testi-more-wrap` centrado) togglea la clase `.expanded`
  del muro y cambia el texto **"Ver más" ↔ "Ver menos"** (+ `aria-expanded`). JS al final del `<script>`.
- Verificado: inicial 4 visibles → click 8 → click 4.

### 2026-07-20 — Testimonios: muro de capturas reales
- Se reemplazó la sección de testimonios (cards de relleno) por un **muro tipo mampostería** con
  8 capturas reales: `images/testimonio-1.JPEG` … `testimonio-8.JPEG` (proporciones variadas 2.54→0.86).
- ⚠️ El pedido decía `.png` pero los archivos están en **`.JPEG`** → se usó la extensión real.
- CSS: `.testi-wall` con **`column-count`** (3 desktop · 2 ≤768px · 1 ≤480px), `column-gap 20px`.
  `.testi-card`: `#1A1A1A`, `border-radius 12px`, `overflow:hidden`, sin padding, `break-inside:avoid`.
  Imagen `width:100%; height:auto` (respeta proporción). Hover: `scale(1.02)` + borde dorado + glow.
- Título "Lo que dice nuestra *comunidad*" + subtítulo "Mensajes reales de atletas que ya entrenan
  con nosotros". Fade-in aplicado al contenedor `.testi-wall` (no a cada card, para no chocar con el
  transform del hover). Imágenes con `loading="lazy"`.
- Verificado por JS: 8 imágenes cargan, columnas 3/2/1 según viewport, fade-in OK (opacity→1).
  Nota: el Browser pane está congelado (no avanza transiciones ni deja screenshotear), pero la lógica
  es correcta (al quitar la transición, opacity salta a 1).

### 2026-07-20 — Cards de programas: portada única (reemplaza .split-photo)
- Se **reemplazó todo el componente `.split-photo`** (2 fotos + diagonal + encuadre por cara) por una
  **sola imagen de portada** por card, prediseñada por el usuario:
  crossfit `card-crossfit.png` · hybrid `card-hybrid.png` · corredores `card-corredores.png`
  (las 3 son 1200×675 = 16:9, ~780 KB).
- CSS nuevo `.program-card .card-cover`: `aspect-ratio 16/9; object-fit:cover; object-position:center`.
  Bordes redondeados arriba salen del `overflow:hidden` + `border-radius` del card. Glow dorado del
  hover intacto (`.program-card:hover`).
- **Mobile (≤768px):** cards más compactas → imagen `height:200px` (aspect auto), `card-body`
  padding `18px 20px`, h3 1.5rem, gap del grid 20px. Se apilan (1 col ya desde ≤900px).
- Se eliminó todo el CSS de `.split-photo`/`.sp-half`/`.split-line` y los inline de encuadre por cara.
  Las fotos sueltas (`cross-*`, `hybrid-*`, `corredores-*`) ya NO se usan en el index (sí en las
  sub-páginas de programa).
- Verificado por JS: desktop 16:9 (362×204), mobile 200px alto, sin errores de consola.

### 2026-07-18 — Cards compuestas: 4º retoque (corredor cara / diagonal)
- Iteración: 158% cortaba por el borde derecho → 150% la diagonal le tapaba la cara ("se ve menos").
- **Clave:** la cara del chico está a la IZQ de su foto; para que quede entera y despejada de la
  diagonal (que en el medio pasa por ~x51%) hay que acercar/correr a la derecha del corte.
- Valor final: corredores-2 **`195% / 0% 18%`** (cara completa, limpia de la diagonal, centrada en su
  mitad, sin quedar tan pegada como el 175% original).

### 2026-07-18 — Cards compuestas: 3º retoque (corredor + anillas)
- Corredor der (corredores-2, el chico): achicado `175%→158%` + cara a la derecha (`0% 16%`).
- Crossfit izq (cross-1, el de las anillas): la cara está al centro de la foto, así que "achicar" y
  "mover a la izq" son opuestos. El usuario eligió **priorizar izquierda** → `118% / 100% 14%`
  (un toque más grande pero la cara bien ubicada a la izquierda).
- Valores actuales: cross-1 `118% 100% 14%` · cross-2 `170% 27% 40%` · hybrid-2 `155% 78% 62%` ·
  hybrid-1 `140% 60% 59%` · corredores-1 `130% 30% 45%` · corredores-2 `158% 0% 16%`.

### 2026-07-18 — Cards compuestas: 2º retoque (zoom out + cara wallball)
- cross ambas menos zoom, chico corredor menos zoom, y se descubrió que **hybrid-2 (izq) SÍ tiene
  cara** (el del wallball de amarillo, mirando la pelota, ~(47%,58%)) → se reencuadró para mostrarla.
- **Valores finales:** Crossfit L cross-1 `105% / 100% 11%` · R cross-2 `170% / 27% 40%` ·
  Hybrid L hybrid-2 `155% / 78% 62%` (cara wallball) · R hybrid-1 `140% / 60% 59%` (sin cambio) ·
  Corredores L corredores-1 `130% / 30% 45%` (sin cambio) · R corredores-2 `175% / 0% 17%`.

### 2026-07-18 — Cards compuestas: retoque de zoom/encuadre (feedback)
- corredor-2 estaba muy cerca → se alejó (230%→200%). cross alejadas 1-2 pts (135→120, 200→185).
  hybrid-1 no mostraba la cara → se ubicó la cara en (67%,55%) y se reencuadró.
- **Valores finales** (bg-size / bg-position):
  - Crossfit: L cross-1 `120% / 136% 13%` · R cross-2 `185% / 29% 40%`.
  - Hybrid: L hybrid-2 `130% / 82% 38%` · R hybrid-1.PNG `140% / 60% 59%` (cara visible).
  - Corredores: L corredores-1 `130% / 30% 45%` · R corredores-2 `200% / -2% 18%` (cara del chico, alejada).

### 2026-07-18 — Cards compuestas: caras detectadas y centradas por mitad
- Pedido: buscar las caras y centrarlas; en corredores la derecha debía ser la **cara del chico** (2402),
  no la señora.
- Detección con OpenCV: cross-1 cara (46,22) · cross-2 (51,41) · corredores-2 **chico (32,23)** + señora
  (77,29) · hybrid-1/hybrid-2/corredores-1 sin cara detectable (encuadre a ojo).
- Se **refactorizó `.split-photo`**: cada mitad pasó de `<img>` a **`<div class="sp-half">` con
  `background-image`**, para poder `background-size` (zoom) + `background-position` (paneo) por cara.
  Con `<img>`+cover no se podía mover una cara centrada al otro lado; con background sí.
- Valores (bg-size / bg-position) calculados por simulación para centrar cada cara en su cuña:
  - Crossfit: L cross-1 `135% / 97% 14%` · R cross-2 `200% / 30% 40%`.
  - Hybrid: L hybrid-2 `130% / 82% 38%` (medball) · R hybrid-1.PNG `140% / 42% 58%` (cara de la mina).
  - Corredores: L corredores-1 `130% / 30% 45%` · R corredores-2 `230% / 3% 19%` (**cara del chico**,
    con zoom 2.3x para traerla de x32% a la mitad derecha).
- ⚠️ El encuadre por cara es para **desktop (16:9)**. En **mobile** las mitades usan `background-size:
  cover; position:center` (con `!important`) — encuadre aproximado, no el fino por cara.

### 2026-07-18 — Ajuste de encuadre de las cards compuestas (focos)
- Feedback: "no enfoco nada" — con `top center` las fotos mostraban pared/cielo/techo, no a la persona.
- Clave del split: en 16:9 la foto (vertical) llena el ancho y se recorta en vertical → **solo importa
  el % vertical** (`object-position: center YY%`); la mitad izq/der la define el `clip-path`.
- Se simularon las cards reales (con diagonal) y se ajustó:
  - Crossfit: `cross-1` `center 15%` (cara del tipo) · `cross-2` `center center`.
  - Corredores: `corredores-1` `center 82%` (la zancada) · `corredores-2` `center 30%` (runner).
  - **Hybrid: se INVIRTIERON las fotos** (el sujeto de hybrid-2 estaba a la izq de su foto y quedaba
    cortado): izq **`hybrid-2` `center 40%`** (lanzamiento de medball) · der **`hybrid-1.PNG` `center 55%`**
    (la mina en el press, con cara visible). Así se ven las dos personas.
- Limitación del efecto: si el sujeto de una foto cae en la mitad que se recorta, no hay % que lo
  traiga; se resuelve eligiendo bien qué foto va a cada lado (por eso el swap en Hybrid).

### 2026-07-18 — Cards de programas (index): imagen compuesta con diagonal
- Se reemplazaron los 3 placeholders de las cards de programas por un componente **`.split-photo`**:
  - Dos fotos lado a lado separadas por una **diagonal dorada** (#F5A800, 3px). El corte se hace con
    `clip-path` (left `polygon(0 0,56% 0,44% 100%,0 100%)` / right complementario, ~12° de inclinación)
    y la línea es un `<svg>` con `<line>` + `vector-effect: non-scaling-stroke` (mantiene 3px).
  - Ambas fotos en **B&N** (`filter: grayscale(100%)`) → **a color al hacer hover en la card**
    (`.program-card:hover .split-photo img`), transición `filter 0.4s`.
  - Aspect **16:9** en desktop (diagonal vertical). En **≤768px** se apilan verticalmente,
    aspect **3:4** y la diagonal pasa a **horizontal** (se togglean `.line-v` / `.line-h`).
  - Fotos por card (izq `top center` / der `center center`):
    crossfit `cross-1.jpg`/`cross-2.jpg` · hybrid `hybrid-1.PNG`/`hybrid-2.JPEG` ·
    corredores `corredores-1.JPEG`/`corredores-2.JPEG`.
- ⚠️ El pedido apuntaba a `hybrid-1.JPEG`, pero ese archivo **ya no existe** (se reemplazó por
  `hybrid-1.PNG` en un cambio anterior). Se usó `hybrid-1.PNG` (el que existe, y más liviano).
- Verificado por JS: las 6 imágenes cargan, clip-paths y grayscale/hover OK en desktop y mobile.

### 2026-07-18 — Hybrid: cards de "Niveles" → opciones de plan
- Se reemplazaron las 2 cards `Inicial` / `Avanzado` por las dos opciones reales de plan
  (mismo estilo `.level-card`, sin tocar CSS):
  - **"Plan 3 días + 1 corrida"** — "Para quienes buscan equilibrio entre fuerza y running".
  - **"Plan 4 días + 1 corrida"** — "Para quienes quieren maximizar el volumen de entrenamiento".
- El rótulo (`eyebrow`) pasó de "Niveles" a **"Elegí tu plan"** (describe mejor las opciones).

### 2026-07-18 — Hybrid-1 reemplazada por PNG (revertido a cover)
- El usuario cambió la foto: `hybrid-1.JPEG` → **`hybrid-1.PNG`** (1206×1608, 3:4, ~397 KB — mucho
  más liviana que la JPEG de 12,8 MB).
- La nueva es una **escena completa** (press de banca en el gym), no un primer plano → ya no hace
  falta el truco de "alejar". Se **revirtió** a `.prog-media img` normal con `object-fit: cover`
  y `object-position: center center` (el press queda bien encuadrado). Se **eliminó** el CSS
  `.prog-photo-fit` (fondo borroso), ahora sin uso.
- ⚠️ Peso pendiente: ya solo queda `cross-2.jpg` = 21 MB para optimizar (hybrid-1 resuelto con la PNG).

### 2026-06-12 — Se eliminó la sección "Quiénes somos"
- Por decisión del usuario se **borró por completo** la sección `#nosotros` (HTML + todo el CSS
  asociado: `.nosotros-grid`, `.nosotros-text`, `.photo-grid` y toda la animación `.nosotros-visual`
  / `.nv-*` / `jj-*`). No se reemplazó por nada.
- También se quitó el link **"Nosotros"** del navbar (apuntaba a `#nosotros`, ya inexistente) y la
  regla residual en el responsive. La página fluye directo: **Hero → Programas**.

### 2026-06-12 — Fotos de coaches (asesorías) integradas
- El usuario subió `images/coach-erika.png` (433×577) y `images/coach-gonza.png` (538×1427),
  ambas **recortes con fondo transparente** (RGBA).
- Se reemplazaron los placeholders por `<img class="coach-photo">` con `object-fit: cover`,
  proporción 3:4 y un **fondo radial sutil** (`#232323`→`#0d0d0d`) detrás del recorte transparente
  para que la persona no quede flotando.
- `object-position`: Erika `50% 15%` (calza casi exacta en 3:4, con `cover`).
- Gonza: imagen muy alta (538×1427); con `cover` se veía demasiado grande/zoom → se cambió a
  **`object-fit: contain` + `object-position: 50% 100%`** (cuerpo completo, alejado, apoyado abajo).
- El usuario recortó la foto de Gonza (ahora 538×1076, ratio 0.5) y quedó pareja con Erika.
  Se ajustó el tamaño con `padding: 16% 11% 0` en el `<img>`. ⚠️ El archivo venía con un espacio
  en el nombre (`coach-gonza .png`) → se renombró a `coach-gonza.png`.
- Verificado en desktop y mobile: caras visibles, cards parejas. ✅
- Nota: `coach-erika.png` es de baja resolución (433px ancho) → en desktop se agranda un poco;
  si se consigue una más grande, mejora la nitidez.

### 2026-10-11 — Seguimiento de conversión: eventos del Pixel + UTMs en las landings de programas
- **Objetivo:** poder medir el embudo (visita → abre checkout → completa el formulario → paga) antes de
  correr Meta Ads, y saber quién entró/prerellenó el formulario sin depender de DMs.
- **Pixel (ID `1008115118926012`)**: ya estaban PageView (todas las páginas) y Purchase (`pago-exitoso.html`,
  desde `localStorage.hb_purchase`, deduplicado con `sessionStorage.hb_purchase_fired`). Se agregaron en
  `hybrid.html`, `fuerza-corredores.html` y `crossfit.html`:
  - `ViewContent` al cargar la página (`content_name`, `content_ids:[PAY_PROGRAM]`).
  - `InitiateCheckout` al abrir el modal de pago (`openPayModal`), con `value` = precio leído de `#precio-ars`
    y `currency: 'ARS'`.
  - `Lead` en `submitPay()` cuando el insert en `pending_subscriptions` salió bien (antes de ir a Mercado Pago).
  - Helpers `hbTrack()` (envuelve `fbq` en try/catch, nunca rompe el pago) y `hbPrice()`.
  - `SubscribedButtonClick` que se ve en Pixel Helper es automático de Meta, no lo agregamos nosotros.
- **UTMs:** `HB_UTM` captura `utm_source/medium/campaign/content` de la URL (máx. 100 car.) y los guarda en
  `sessionStorage.hb_utm` para que sobrevivan a la navegación interna. Se insertan junto con el pending en
  `pending_subscriptions`. **Fallback:** si el insert con UTMs falla (columnas inexistentes), reintenta sin ellas
  para no bloquear nunca un pago.
- **SQL (ya ejecutado por Erika en Supabase):** columnas `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`
  (text, nullable) en `pending_subscriptions`.
- **Convención de links:** DMs automáticos `?utm_source=instagram&utm_medium=dm&utm_campaign=corro` (y `=hibrido`);
  anuncios (cuando se corran) `utm_source=instagram&utm_medium=paid&utm_campaign=<nombre>&utm_content=<creativo>`.
  Los parámetros de URL solo hacen falta para links de anuncios; todavía no se corren ads.
- **Tests (Playwright, Supabase stubbeado):** en los 3 landings salen exactamente PageView → ViewContent →
  InitiateCheckout → Lead; insert con UTMs OK; sin UTMs el insert es el original; con columnas inexistentes
  reintenta sin UTMs y sigue al pago. Sin errores JS.
- ✅ **Deploy:** commiteado y pusheado a `main` el 2026-10-11 (GitHub Pages). Antes del push, Pixel Helper en
  hbperformance.fit mostraba solo PageView + SubscribedButtonClick (`sw.js` es push-only, no cachea).
  **Pendiente:** re-verificar con Pixel Helper que aparezcan ViewContent / InitiateCheckout / Lead en vivo.
- 📝 CLAUDE.md (sección "Tracking — Meta Pixel") actualizado con estos eventos y la captura de UTMs.
- 🔎 **Hallazgo abierto (pending_subscriptions):** `process-payment` borra el pending al terminar el alta
  (~línea 470, también como guard de idempotencia) y lo matchea por email del pagador (case-insensitive; fallback
  por recencia solo si hay un único pending en 15 min). Aun así, **una alumna compró y su fila seguía en pending**.
  Posibles causas a revisar en logs de la Edge Function: el pago se procesó por otra vía/rama (renovación o
  "webhook redundante" que no borra), el alta quedó en manual (`ALTA MANUAL REQUERIDA`), o falló el delete.
  Hasta confirmarlo, **no asumir que "pending = no pagó"**: cruzar con `profiles`/`payments`.
- Estado de los leads actuales (oct-2026, ver `pending_subscriptions` en Supabase): 1 compró; 1 lead de
  Fuerza para Corredores y 1 de CrossFit no completaron el pago. Siguiente paso sugerido: seguimiento breve a ambos.
  (Sin nombres acá: el repo es público.)
- **Pendientes de marketing:** confirmar cuenta publicitaria correcta (HB Performance vs "PAYPAL"), recrear la
  audiencia de retargeting en esa cuenta, filmar videos de CTA para retargeting, lanzar campaña de Tráfico
  (~USD 130 tráfico / ~70 retargeting), y cerrar el copy de la slide 5 del carrusel Hybrid.

### 2026-10-14 — Nuevo número de WhatsApp oficial
- Número de Erika `5491169377543` → **`5491159574043`** (+54 9 11 5957-4043) en los links hardcodeados:
  `asesoria-erika.html` (CTA, se conservó el `?text=` precargado), `app/set-password.html` (link inválido),
  `app/dashboard.html` (error al cancelar). Docs actualizadas (CLAUDE.md, app/CLAUDE.md, app/CONTEXTO.md;
  la entrada histórica del cambio anterior quedó como estaba).
- El resto de las páginas (crossfit/hybrid/corredores, pago-exitoso, Guía del dashboard) toma el número de
  `site_config.whatsapp_erika` → **se cambia desde admin → Configuración → Contacto (WhatsApp)**.
- Número de Gonza sin cambios. Placeholder del input en admin (`9 11 3643 3379`) sin tocar.
- ⏳ **Pendiente (Erika):** guardar `91159574043` en admin → Configuración → WhatsApp Erika (hasta entonces las landings usan el número anterior).

### 2026-10-15 — Alta manual: pago de Fuerza para Corredores sin cuenta (reintento de pago)
- **Síntoma:** un alumno pagó Corredores (2do intento; el 1ro fue rechazado) y no tenía cuenta ni le llegó mail.
- **Causa (confirmada en logs de `process-payment`, 11:22 AR):** llenó el modal de pago **dos veces** (una por
  intento, con 7 min de diferencia) → 2 pendings con el mismo email. El webhook `preapproval updated` llega con
  `payer_email:""` → solo queda el fallback por recencia → `Recencia AMBIGUA: 2 pendings` → `ALTA MANUAL REQUERIDA`.
  El email distinto entre MP y el modal NO fue la causa (con el webhook de preapproval hubiera fallado igual).
- **Corrección manual:** alta desde admin ("+ Asignar atleta", programa corredores → invite) + SQL: `UPDATE profiles`
  con el `mp_subscription_id` (preapproval id sacado del log `MP Preapproval:`), `INSERT` en `payments`
  (`alta_nueva`, bruto 40.000 / neto real de MP, `mp_payment_id` = n° de operación) y `DELETE` de los 2 pendings.
  Verificado: perfil activo, sub vinculada, pago registrado, 0 pendings.
- ✅ **Arreglo de fondo (mismo día) en `process-payment`:** en el fallback por recencia, si todos los pendings
  recientes (15 min) son del MISMO email → se toma el más reciente (ya no es "ambiguo"); solo con emails distintos
  sigue cayendo a manual. Tras el alta se borran **todos** los pendings de ese email+programa (no solo el
  matcheado). Helper `normEmail()` (lower+trim) para todas las comparaciones. Corregido el comentario "30 min" → 15.
- **Probado:** handler real corrido en Node con Supabase y MP stubbeados: 1 pending, 2 del mismo email, 2 de emails
  distintos (manual), match por payerEmail con duplicado viejo, reenvío del webhook tras el alta (skip silencioso) y
  mismo email en otro programa (no se borra). Todo OK; con el código anterior falla el caso del reintento.
- ⏳ **Pendiente (Erika):** desplegar `process-payment` en Supabase (no se auto-deploya).

### 2026-10-15 (b) — Admin: vista 🎯 Leads (seguimiento de `pending_subscriptions`)
- **Para qué:** ver a quienes completaron el formulario de pago y no terminaron de pagar, y hacerles seguimiento.
- **admin/index.html** — item nuevo **🎯 Leads** en el sidebar (entre Pagos y Configuración) con badge de
  **sin contactar** (`#leadsTabBadge`, se calcula al cargar el admin; no cuenta a los que ya son alumnos).
  Vista `#view-leads` (`loadLeads` / `renderLeads` / `updateLead`), mismos patrones que Pagos (`.rank-controls`,
  `.al-table`, `progBadge`, `flash`):
  - Columnas: nombre, programa, días desde `created_at`, origen (`utm_medium / utm_campaign` o "directo"),
    contacto (botón WhatsApp o "sin teléfono" + email), check **Contactado** (guarda `contacted_at`, muestra la
    fecha) y **nota** editable (`contact_note`, se guarda al salir del campo).
  - Orden: sin contactar primero, después más recientes arriba. Filtros: programa y contactado / sin contactar.
  - Si el email (lower+trim) ya existe en `profiles` → etiqueta **"Ya es alumno"**, oculto por defecto
    (toggle "Mostrar los que ya son alumnos (N)").
  - **Normalización del teléfono para wa.me** (`leadWaNumber`): solo dígitos → saca ceros iniciales → si empieza
    con `54` queda igual → si quedan 10 dígitos antepone `549` → si no, se usa tal cual.
  - UPDATE con `.select('id')`: si RLS devuelve 0 filas muestra error (no un éxito falso).
  - **Degradación:** si todavía no existen `contacted_at`/`contact_note`, la lista se ve igual con un aviso, sin
    check ni nota, y el filtro de estado deshabilitado.
- **SQL nuevo `supabase/leads.sql`** (idempotente): `contacted_at timestamptz` + `contact_note text`, policy
  **SELECT** ("Admin ve pending", recreada igual) y **UPDATE** ("Admin actualiza pending") solo para
  `get_my_role()='admin'`. La policy de INSERT anónimo no se toca. Incluye query opcional para listar las policies.
- **Verificación:** syntax-check de los 2 scripts inline (`new Function`) → 0 errores; todos los IDs del JS existen
  en el markup. Prueba en navegador con Supabase falso y datos ficticios: badge, orden, filtros, toggle de alumnos,
  check/nota (payload correcto), modo sin columnas y las 8 secciones del admin abren sin errores JS.
- ✅ **SQL ejecutado por Erika** en Supabase (2026-10-15) y vista probada en real (check + nota guardan OK).
  Commiteado y pusheado a `main`.

### 2026-10-19 — Ventana de acceso `access_from` (PREPARADO, sin ejecutar ni deployar)
- **Objetivo:** que un alumno NUEVO no vea planificaciones de semanas anteriores a su alta (pensando en una futura
  semana de prueba). Solo hacia atrás; hacia adelante no se limita. `access_from` NULL = ve todo (todos los actuales).
- **Relevado contra el esquema real** (dump de `pg_policies` + columnas que pasó Erika): planning_days / planning_blocks /
  exercise_links tienen permissive hybrid-aware + admin + restrictive `is_active_athlete()`. `planning_days.date` NOT NULL.
  `block_rm_exercises` ya no existe (dropeada 2026-07-28) → fuera de alcance. 30 athletes / 2 admins.
- **SQL preparado (NO corrido):** `supabase/migrations/20261019_access_from.sql` → columna `profiles.access_from date`
  (sin default) + helpers SECURITY DEFINER `athlete_can_see_date/day/block` (NOT EXISTS: solo pueden dar false a un
  atleta con access_from seteado; admin nunca) + 3 policies RESTRICTIVE nuevas "Ventana de acceso (access_from)"
  (SELECT, authenticated). No toca ninguna policy existente. **Aprobado por Erika** tras revisión.
  Rollback en DOS archivos (para no editar SQL en una emergencia), todos los scripts en `begin; … commit;`:
  · `20261019_access_from_ROLLBACK_apagar.sql` — **el de uso por defecto**: borra las 3 policies + funciones y deja la
    columna. Seguro aunque la process-payment nueva esté deployada.
  · `20261019_access_from_ROLLBACK_completo.sql` — además borra la columna. ⚠️ NO correrlo con la process-payment nueva
    deployada (rompería las altas): solo después de volver process-payment a la versión anterior.
- **Código aplicado en local (sin commit ni deploy):** process-payment alta nueva → `access_from = arMondayStr()`
  (lunes AR, UTC-3 fijo; probado con bordes domingo-noche/mes/año); reactivación y create-athlete sin cambios (no lo
  tocan). `app/dashboard.html` → `ACCESS_FROM` + `beforeAccess` / `updateProgNavLimits`: "←" de día y "Mes anterior"
  deshabilitados en el límite, días previos del calendario `.locked` (no clickeables), `goToProgramaDay` y
  `loadProgramaDay` clampean a access_from (UX; la protección real es la RLS). esbuild OK, syntax-check OK; probado
  con Supabase stub: con access_from bloquea 1–18/oct y deja 19–31; con NULL navega hacia atrás sin límite.
- ⚠️ **Orden obligatorio:** primero el SQL, después el deploy de process-payment (si no, el insert del alta falla).
- 🔎 **Hallazgo previo (no de esta tarea):** `is_active_athlete()` en producción sigue cortando por
  `payment_failed_at + 3 días`, pero desde 2026-09-27 la gracia la decide `payment_grace_until` (hasta 15 días). Un
  alumno con cobro fallido entre el día 4 y el corte real ve el dashboard pero **sin planificación** (la RLS ya lo cortó).
  Arreglo pendiente aparte: actualizar la función para usar `payment_grace_until`.

### 2026-10-24 — access_from: regla de reactivación + pendientes de seguridad
- **Decisión (Erika):** toda alta por pago arranca con `access_from` = lunes AR de la semana del alta, incluida la
  REACTIVACIÓN de alguien que **vuelve después de haberse ido**. Un alumno activo que se re-suscribe (cambio de tarjeta,
  de programa, duplicado) **conserva** su access_from. create-athlete sigue sin setearlo. Perfiles actuales no se tocan.
- Verificado: un cobro mensual normal **no** pasa por la rama `existingProfile` (la renovación corta antes por
  `mp_subscription_id`); solo llega ahí quien vuelve a llenar el modal de pago (suscripción nueva).
- ✅ **Condición de "vuelve" confirmada y aplicada en local (2026-10-30, sin commit ni deploy):** `isReturningAthlete()` =
  `cancelled` sin días pagos vigentes **o** `payment_grace_until` vencido (el corte por cobro fallido deja
  `subscription_status = 'active'`). Reintento exitoso de MP con la misma suscripción = renovación: conserva su historial.
- ⏳ **Pendientes en sesiones aparte (orden acordado):**
  1. **ANTES de la Fase 2 — process-payment, cruce de pendings en avisos de `preapproval`:** un webhook
     `subscription_preapproval` de una suscripción YA vinculada llega sin payer_email, cae al matcheo por recencia
     (15 min) y recién después chequea "webhook redundante". Si otra persona llenó el modal del mismo programa en esa
     ventana, se le da de alta con la suscripción de otro alumno. Fix propuesto: chequear `mp_subscription_id` ya
     vinculado ANTES de buscar el pending.
  2. **Después de cerrar la Fase 1 — `is_active_athlete()`:** sigue cortando por `payment_failed_at + 3 días`; debe usar
     `payment_grace_until` (hoy sin alumnos afectados, según Erika).
  3. **Prioridad baja — admin, alumnos cortados por cobro fallido:** siguen con `subscription_status = 'active'`, así que
     el admin probablemente los cuenta como activos aunque no tengan acceso. Revisar cómo mostrarlos distinto.

### 2026-10-26 — Editar email del alumno desde admin + detección de typos en el modal de pago
- **Disparador:** una alumna pagó y el mail de ingreso no le llegó porque su email quedó guardado con typo
  (`@gmail.con`). No había forma de corregir el email de un alumno (vive en Auth y en `profiles`).
- **Edge Function nueva `update-athlete-email`** (verify_jwt ON, admin-only por JWT como set-athlete-password):
  `{ old_email, new_email, resend_invite }`. Valida formato + que el nuevo no exista en profiles ni auth.users; cambia
  Auth (`email_confirm: true`) y después profiles; si profiles falla, revierte Auth. Reenvío del mail de ingreso con
  **recovery link** (`generateLink` + Resend, fallback `resetPasswordForEmail`): el invite falla con usuarios existentes
  y `set-password.html` acepta el token de recovery igual que el de invite.
- **Admin:** botón "✏️ Editar email" en el panel del alumno → modal `#modalEmail` (checkbox "Reenviar mail de ingreso"
  tildado). Fix de paso: `#modalSetPw`/`#modalEmail` con z-index 300 (se abrían detrás del panel lateral, z 260).
- **Landings (crossfit/hybrid/fuerza-corredores):** sugerencia "¿Quisiste decir …@gmail.com?" para typos de dominio
  (`.con`, `.coom`, `.cmo`, `gmial`, `gmai`, `hotmial`, `yahooo`, etc.). No bloquea: "No, está bien" sigue al pago.
- **Probado:** function con handler real en Node + stubs (13 casos: feliz, sin reenvío, 401/403, formato, duplicado en
  profiles y solo en auth, old_email inexistente, revert de Auth si falla profiles, fallbacks de mail). Landings en el
  navegador (sugiere, corrige, confirma y sigue; emails válidos sin aviso). Modal del admin con harness (sb falso).
- `.claude/launch.json`: config `static-node` (puerto 5501) porque en esta PC no hay python.
- ⏳ **Pendiente (Erika):** deploy `supabase functions deploy update-athlete-email` y corregir el email de la alumna
  desde admin (+ verificar su perfil/pago con el SQL que se pasó por chat).

### 2026-10-30 — access_from en producción (Fase 1)
- ✅ Migración `20261019_access_from.sql` corrida por Erika. Verificado: 3 policies "Ventana de acceso (access_from)"
  RESTRICTIVE/SELECT presentes, 0 perfiles con access_from, un alumno sigue viendo su historial.
- ✅ `process-payment` deployada por Erika (confirmado por ella; sin verificación independiente del código en Supabase).
- ✅ `app/dashboard.html` publicado con este commit.
- ✅ **Cuenta de prueba restringida (2026-10-30):** UI OK (navegación y calendario limitados). RLS OK simulando la sesión de esa cuenta en el SQL Editor (rol authenticated + JWT): de 18 días, 88 bloques y 191 exercise_links anteriores a access_from, 0 visibles en los tres.
- ⏳ **Pendiente de probar:** renovación de una cuenta con access_from, y la primera
  alta nueva / reactivación reales (revisar que quede el lunes correcto). El webhook completo no se probó de punta a punta.
- Nota de operación: al copiar SQL o código desde el editor usar Ctrl+C; el 30/10 la migración local quedó vacía (se
  restauró antes de commitear) y su texto se pegó primero por error en el editor de la Edge Function (deploy falló, sin efecto).

### 2026-10-30 (b) — process-payment: no cruzar pendings en avisos de suscripciones ya vinculadas
- **Problema:** un aviso `subscription_preapproval` (o una cuota `scheduled`) llega sin email. Si la suscripción ya era
  de un alumno y otra persona había llenado el formulario del mismo programa en los últimos 15 min, se creaba una cuenta
  para esa persona, sin pagar, con la suscripción del alumno. Después `maybeSingle` no reconocía los cobros del alumno.
- **Arreglo (deployado por Erika el 2026-10-30, tras consulta de cruces sin filas y simulación 18 de 18):** al entrar en `status === 'authorized'` se chequea primero si
  `mp_subscription_id` ya está en `profiles`: si está, responde `already_provisioned` sin buscar pending; si la consulta
  falla, responde 500 para que MP reintente. El fallback por recencia NO se tocó.
- **Único cambio de comportamiento:** baja en admin con la sub vieja viva y pending propio: ya no reactiva con la sub
  vieja; reactiva cuando llega el aviso de la sub nueva.
- **Simulación de avisos (correr ANTES de cada deploy de process-payment, desde la raíz del repo):**
  `node supabase/tests/process-payment.sim.mjs` — corre el código real con MP y Supabase simulados (@example.test), sin
  red ni base. Tiene que terminar con todos los casos OK (hoy 32 de 32) (sale con código 1 si algo falla). Los casos "CONOCIDO" fijan
  los cruces abiertos: si se arreglan, hay que actualizarlos. Con la versión anterior falla 5 casos (detecta el cruce).
  Prueba la lógica de la función, NO cómo se comporta MP en realidad.
- **Antes de deployar:** correr `supabase/checks/detectar_cruces.sql` (solo lectura, suscripciones duplicadas en `profiles`
  (`group by mp_subscription_id having count(*) > 1`); si devuelve filas, corregir esos perfiles primero.
- **Privacidad:** se reemplazó el nombre y un email reales por "alumno de prueba" en process-payment, app/CONTEXTO.md y
  supabase/payment_grace.sql. El repo es PÚBLICO: esos datos siguen en el historial de git hasta que se decida limpiarlo.
- ⏳ **Pendientes nuevos:**
  1. **Paso siguiente — fallback por recencia en planes pagos:** puede asignar una suscripción a otra persona (pending
     propio con más de 15 min, o mail de MP distinto al del formulario). Propuesta: no dar de alta por recencia y esperar
     el cobro, que trae el email. Primero medir cuántas altas lo necesitaron.
  2. **Prioridad baja — email ajeno en el formulario:** alguien escribe el email de otra persona y paga → se reactiva
     ese perfil y se cancela su suscripción.
  3. **Fase 2 — probar con cuentas de prueba de MP:** si un preapproval por API (sin plan, `pending`,
     `external_reference` = id del pending) acepta `free_trial`, y qué pasa si se paga con un mail distinto a `payer_email`.

### 2026-10-30 (c) — Revisión de secretos (archivos actuales + todo el historial)
- Sin secretos de servidor: 0 coincidencias de claves de Mercado Pago, Resend, service_role/JWT, `sb_secret_`, tokens de
  GitHub ni claves privadas. Nunca se commitearon `.env` ni `Codigos.txt` (está en `.gitignore`).
- Solo 2 claves, ambas de front: publishable de Supabase (pública por diseño) y la key de YouTube en `admin/index.html`
  (⏳ confirmar en Google Cloud que esté restringida por dominio; pendiente desde la auditoría del 2026-08-06).
- Búsqueda por patrones: no detecta un secreto con formato no contemplado.

### 2026-10-30 (d) — Fase 2, etapa 1: script para probar identificación con planes
- `supabase/tests/mp-etapa1.mjs` (local, sin commit). Se descartó el entorno de prueba de MP (rechazaba el pago). Ahora opera en PRODUCCIÓN sobre un único plan de prueba técnica ($100, 1 día gratis), con candados. Antes: menú con un plan de
  7 días gratis, genera links con `external_reference`, revisa suscripciones, busca por mail, analiza la URL de regreso y
  compara una cancelación antes/después. Pide la credencial oculta, no la guarda y rechaza las de producción.
- No toca Supabase ni `process-payment`. Probado solo con MP y terminal simulados; falta correrlo contra MP real.
- **Decisiones (Erika):** el plan de CrossFit volvió a 0 días el 19/10, la suscripción de su prueba está cancelada y ningún alumno cambió su fecha de cobro. Orden de identificación: opciones con plan → c3 (API con plan y tarjeta cargada con el componente oficial de MP, datos directo a MP) → "sin plan" solo si c3 falla. Ya no se confía en los pendings sin identificación: alta manual.
- **Etapa 1 con cuentas reales (2026-10-31):** cuenta de trabajo cobra, MP personal paga, sin usar el formulario del sitio. Simulación ampliada (27 de 27): un plan que `process-payment` no conoce responde 422 sin alta, sin reactivar y sin tocar pendings, aunque haya perfil o pending con el mail del pagador. Excepción (caso CONOCIDO): si `external_reference` es un programa válido sí se resuelve; por eso el script solo genera referencias `ETAPA1-...`. MP no documenta monto mínimo: $100 está sin confirmar. Los candados se probaron con MP simulado, no contra MP real.

### 2026-10-31 — Fase 2: resultados de la etapa 1 y plan actualizado (sin código)
**Resultados con cuentas reales** (una sola suscripción de prueba, pagada con dinero disponible; tarjeta sin probar; ids y mails fuera del repo):
- `external_reference` en el link del plan: **descartada**, la suscripción queda con el campo vacío.
- Volver a consultar la suscripción: **descartada**, `payer_email` siguió vacío a la hora y media.
- Página de regreso: **funciona**, vuelve con `preapproval_id` y es la suscripción correcta.
- Búsqueda por mail: funciona solo con el mail de la cuenta de MP del pagador. Con otro mail da 0.
- `payer_id`: viene aunque `payer_email` esté vacío. Coincidió entre dos suscripciones de la misma cuenta (19/10 y 31/10).
- ✅ **Etapa 1 cerrada (2026-11-01).** Primer cobro: aprobado por $100, cerca de 1 h 20 después de la hora programada. El mail del pagador vino en el pago; la suscripción y su aviso siguieron con `payer_email` vacío.
- `process-payment` con el plan desconocido, en real: todos los avisos terminaron en 422 "No se pudo determinar el program", sin ningún "User created/activated". MP reintentó cada 15-20 min. El perfil de Erika quedó igual.
- Cancelación: pasa a `cancelled` y MP **sigue devolviendo `next_payment_date`**. Durante la prueba esa fecha sirve como fin del acceso, pero el sistema no debe tomarla como cobro futuro en una suscripción cancelada.
- Cierre: pago devuelto y plan de prueba cancelado por Erika desde el panel.
- Para la etapa 6: el cobro puede llegar más de una hora después de la fecha, así que el acceso no puede cortarse justo al vencer la prueba.

**Decisión (Erika): seguimos con PLANES.** Los planes de prueba de producción se crean por API, como el de la etapa 1, con la página de regreso configurada. Después Erika edita los días de prueba desde el panel de MP. c3 y "sin plan" quedan sin uso mientras esto funcione.

**Identificación:**
1. **Principal:** la página de regreso de prueba manda al servidor el `preapproval_id` y el id del pending (guardado en el navegador al completar el formulario).
2. **El servidor no confía en la dirección.** Consulta la suscripción en MP y exige: plan de prueba, `authorized`, no vinculada a ningún perfil, creada después del pending y hace poco. Si algo no cierra: alta manual.
3. **Respaldo si no vuelve a la página:** búsqueda por el mail del formulario dentro del plan de prueba. Si no encuentra exactamente una: alta manual. **Nunca recencia.**
4. **`payer_id` en `profiles`**, para detectar a quien repite la prueba con otro mail y la misma cuenta de MP.

**Decidido también (propuesto por Claude, aprobado por Erika el 2026-11-01):**
- El plan de la suscripción tiene que ser el del programa del pending, y el pending no puede estar ya usado.
- Ventana de "hace poco": 2 horas entre pending y suscripción.
- Índice único en `profiles.mp_subscription_id`, porque el regreso y el webhook pueden llegar a la vez. Antes correr `supabase/checks/detectar_cruces.sql`.
- El webhook de un plan de prueba dispara el respaldo: nunca da de alta por sí solo.
- `payer_id` ya usado: sin alta automática, queda para revisión.
- **Alta manual pendiente:** cada caso aparece en admin → Pruebas. Esa suscripción sigue viva en MP y **va a cobrar** aunque la persona no tenga acceso: hay que dar el alta o cancelarla antes del cobro.
- Primer cobro de una suscripción sin vincular en plan de prueba: sin alta automática, y aviso para resolverlo a mano.
- Sin id del pending en el navegador (ver riesgos): el regreso le pide el mail del formulario y sigue con las mismas verificaciones.

**Riesgos sin probar (van en la etapa 8):**
- Celular: link abierto desde Instagram/WhatsApp, pago en la app de MP y regreso en otro navegador, sin el id del pending.
- Editar los días desde el panel: confirmar que el plan conserva la página de regreso y que sigue volviendo con `preapproval_id` (la etapa 1 no editó el plan).
- Pago con tarjeta y regreso.
- `payer_id` no sirve contra alumnos anteriores: `profiles` no lo tiene. Para ellos sigue valiendo el control por mail.

**Etapas:**
1. Identificación: ✅ cerrada el 2026-11-01.
2. ✅ Datos (cerrada el 2026-11-02): marca de prueba en el pending; en el perfil estado de prueba (cuatro valores), inicio, fin y fecha de resolución; `payer_id`; índice único.
3. Planes de prueba creados por API con la página de regreso (Erika edita los días desde el panel) + función de entrada: elegibilidad, mensaje genérico, límite de intentos, pending creado por el servidor, id devuelto al navegador.
4. Alta de prueba: función de identificación (regreso + respaldo) y `process-payment`.
5. `prueba.html`, página de regreso propia, Pixel `StartTrial` sin `Purchase`.
6. Primer cobro y cancelación: incluye la marca en `cancel-subscription`, fin de acceso si cancela en MP, corte si el cobro es rechazado. + conteo de días de la prueba en el perfil del portal y aviso del día 6 "se termina tu semana gratis" (pedidos de Erika 2026-11-04).
7. Admin → Pruebas: En prueba, Canceló, Siguió, Cobro rechazado, conversión, altas manuales pendientes.
8. Prueba real de 1 día, con los riesgos de arriba. ⚠️ Antes: revisión legal del texto del cobro automático y del botón de arrepentimiento (Ley 24.240). ⚠️ Antes de abrir al público: correr también la prueba real de la etapa 5b (alta paga con una cuenta de MP que ya usó la prueba), `supabase/checks/etapa5b_pruebas.md` pasos 7 a 20.
9. Prueba real de 7 días; después Hybrid y Corredores.

### 2026-11-01 — process-payment: error si no se guarda el perfil + migración de la etapa 2 (local)
- **Arreglo en local (sin commit ni deploy):** si falla el guardado del perfil en un alta o una reactivación, responde 500 para que MP reintente, sin borrar el pending, sin registrar el cobro y sin loguear "User created/activated". Buscar `PERFIL NO GUARDADO` en los logs.
- **Alta nueva:** además borra el usuario de Auth recién invitado, porque si no el reintento fallaría siempre en el invite. No lo borra si ya tiene perfil o si no se pudo comprobar (`ALTA MANUAL REQUERIDA`). El mail de invitación de ese intento ya salió y su link deja de servir.
- **Simulación:** 32 de 32; los 5 casos nuevos fallan con el código anterior. No prueba Auth real.
- **Reactivación (aprobado por Erika, 2026-11-02):** la suscripción vieja se cancela en MP recién después de guardar el perfil. Simulaciones: 32 de 32 y 21 de 21. Se deploya después del arreglo de `profiles`.
- **Etapa 2:** `20261101_trial_datos.sql` aprobada en diseño por Erika, **sin ejecutar**, y se corre recién con el arreglo deployado. Rollbacks: `_ROLLBACK_apagar` (saca trigger, función y policy) y `_ROLLBACK_completo` (también columnas e índices). Probados en Postgres en memoria con un esquema mínimo, no contra la base real.
- **Permisos de alumnos:** confirmado el 2026-11-02 con `supabase/checks/permisos_profiles.sql`, ver la entrada siguiente.

### 2026-11-02 — URGENTE: un alumno podía editar cualquier columna de su perfil (lista blanca en producción)
- ✅ **Migración corrida por Erika y probada desde la consola con su cuenta de prueba:** rechazados `role`, `subscription_end`, `access_from`, `subscription_status` y `program`; `full_name` guarda. Reenviar un valor igual al actual no da error, y con un valor distinto se rechaza.
- **Hueco confirmado por Erika:** `authenticated` tiene UPDATE sobre `profiles`, la policy propia solo exige `auth.uid() = id` y no había triggers. Un alumno puede cambiarse `role` a admin, vencimiento, estado, `access_from`, etc.
- **Propuesta:** `20261102_profiles_lista_blanca.sql`, con trigger BEFORE UPDATE. El alumno solo puede cambiar `full_name`, `phone`, `avatar_url`, `hybrid_variant` y `shortcut_guide_seen`; una columna nueva queda protegida. Admin, `service_role` y SQL Editor sin límite. Rollback: `_ROLLBACK_apagar`.
- **Probado** en Postgres en memoria con un esquema armado desde la documentación (42 de 42), también junto con la etapa 2. No probado contra la base real.
- **Orden:** 1) lista blanca, 2) deploy de `process-payment`, 3) etapa 2.
- ⏳ **Revisar con resultados:** `supabase/checks/auditar_perfiles.sql` (señales de abuso; no hay historial de cambios) y `supabase/checks/auditar_permisos.sql` (todas las tablas y Storage).
- ✅ `process-payment` (error si no guarda y cancelación después de guardar) deployada por Erika el 2026-11-02, con control de cruces sin filas.
- **Registro de Auth:** "Allow new users to sign up" estaba prendido. El código oficial de Auth solo lo verifica en el registro público, no en la invitación; la documentación no lo aclara. ⏳ Apagarlo y probar ingreso, recuperación e invitación.
- ⏳ **Cuentas de Auth sin perfil:** 4, ninguna pagando; 3 identificadas y 1 sin reconocer (sin datos en el repo). Antes de borrarlas: `supabase/checks/antes_de_borrar_usuarios.sql`. Supabase no deja borrar un usuario con archivos en Storage.
- **Propuesta local (sin commit ni deploy):** en un alta nueva con mail confirmado en Auth y sin perfil, el invite falla y hoy responde 500: la persona paga sin acceso. `process-payment` reusa ese usuario, le crea el perfil y manda un mail de ingreso (link de recuperación). No toca un usuario que ya tenga perfil. Requiere el registro apagado. Simulaciones: 39 de 39 y 21 de 21; no prueba Auth real.
- ⏳ **Borrado de alumnos en admin (solo análisis):** borra el perfil y deja Auth, borra sus pagos en cascada y no cancela en MP. Recomendado: baja para alumnos reales; eliminar solo para pruebas y errores, con una Edge Function.
- **Decisiones (Erika, 2026-11-02):** diff del alta con mail ya existente en Auth aprobado, queda en local sin commit y se deploya el día que apague el registro y haga las pruebas. Para alumnos reales se usa "Dar de baja", no "Eliminar". Hoy ninguna de las 4 cuentas sin perfil está pagando ni tiene acceso.
- ⏳ **Orden de pendientes:**
  1. ✅ Etapa 2: `20261101_trial_datos.sql` corrida por Erika el 2026-11-02. Verificado en la base real: 6 columnas nuevas, 0 perfiles y 0 pendings marcados; un INSERT anónimo normal pasa y uno con `is_trial = true` da error de RLS.
  2. Apagar el registro + pruebas + deploy del arreglo del alta con mail ya existente en Auth.
  3. Consultas de la cuenta desconocida y borrado de las 4 cuentas.
  4. Edge Function `delete-athlete` para el botón Eliminar.
  5. `send-push` / `notifications`, `full_name` escapado y resto de la tabla de riesgos (detalle abajo).
- ⏳ **Detalle del punto 5, en este orden** (riesgos vistos en código y documentación; salvo que se indique, sin confirmar en la base):
  1. `send-push` sin autenticación (confirmado en el código) y `notifications` con INSERT abierto.
  2. Revisar que `full_name` esté escapado en todo el admin.
  3. El resto: INSERT y DELETE sobre el propio perfil; registro abierto en Auth; escrituras sin el corte de `is_active_athlete()`; INSERT de `messages` con `from_id = auth.uid()` sin límite de canal; INSERT abierto en `pending_subscriptions`; firma del webhook de MP en modo monitor (confirmado en el código); buckets públicos de imágenes.

⏳ **Pendiente nuevo, para revisar más adelante:** hoy, si un link tiene `external_reference` = un programa válido (por ejemplo `hybrid`), `process-payment` resuelve el programa con eso y reactiva un perfil aunque el plan sea desconocido (caso CONOCIDO de la simulación).

Script: la hora se muestra en formato de 24 horas. Sin commit ni push.

### 2026-11-01 — process-payment: cobros aprobados que no quedaban en `payments`
- **Problema:** 4 cobros automáticos sin fila en `payments` (2 altas, 2 renovaciones). Ya cargados a mano, sin backfill. Los logs de esas fechas no existen: la causa de cada caso sigue sin confirmar hasta consultar MP.
- **Causa de fondo:** el cobro solo se registraba por dos caminos (renovación con la suscripción correcta y alta por `authorized_payment`). En los demás la función respondía OK y MP no reintentaba: avisos casi simultáneos, suscripción distinta a la guardada, cobro todavía en proceso, aprobado con cuota en `recycling`, o error al consultar MP o al guardar.
- **Arreglo:** con cobro aprobado y perfil identificado se registra siempre. Por mail del pagador se registra sin revincular (log `SUSCRIPCION SIN VINCULAR`). Errores de MP o del guardado → 5xx para que MP reintente; cobro en proceso → 503. Sin perfil o con la suscripción en 2 perfiles → log `COBRO SIN REGISTRAR`, sin adivinar. El 1er cobro queda `alta_nueva` aunque entre por la rama de renovación.
- **Sin cambios:** el bloque de gracia y corte es idéntico (comparado con diff). Solo se agregó antes el registro del cobro aprobado con cuota en `recycling`: si ese guardado falla, responde 500 y la gracia se aplica en el reintento.
- ⏳ **Abierto:** un cobro aprobado con cuota en `recycling` todavía marca fallo de cobro a quien pagó. No se tocó por ser lógica de gracia.
- **Pruebas:** `supabase/tests/process-payment-pagos.sim.mjs` nueva, con `mp_payment_id` único como la base real y varios avisos por caso, incluidos avisos repetidos. Contra el código anterior fallaban 11 de 20; ahora pasan todos. Simulación anterior sin cambios de resultado. Solo simulación: falta ver el comportamiento real de los reintentos de MP.
- ⏳ **Pendiente (Erika):** deploy de `process-payment`. Botón "Sincronizar con MP": se decide con los resultados de las consultas.

### 2026-11-02 — Fase 2, etapa 3: propuesta (sin deploy, sin SQL, sin commit)
- `supabase/tests/mp-plan-prueba.mjs` (local): crea y verifica el plan de prueba de CrossFit. Probado solo con MP simulado.
- Plan guardado en `site_config.mp_trial_plan_crossfit`; `process-payment` solo mapea `mp_plan_*`, así que hasta la etapa 4 responde 422 a ese plan.
- **Indispensable antes de crear cualquier pending de prueba:** `process-payment` tiene que ignorar `is_trial = true` al buscar y limpiar pendings; si no, el alta de un comprador pago puede tomar el pending de prueba de otra persona. Va en el mismo archivo que el arreglo del alta con mail en Auth, por eso conviene apagar el registro antes.
- Alta con mail en Auth y filtro `is_trial` listos en local para el mismo deploy. Simulaciones: 43 de 43 y 21 de 21; los 4 casos de prueba fallan sin el filtro.
- Decisiones de Erika: pending de prueba sin usar se reusa y renueva su fecha; cuenta en Auth = no elegible; el registro se apaga antes de ese deploy.
- `20261102_trial_intentos.sql` y su rollback, locales y sin ejecutar: `trial_attempts` e índice único por mail de pending de prueba. Probados en Postgres en memoria (18 de 18).
- ✅ **Registro de Auth apagado por Erika y probado en la base real (2026-11-02):** ingreso OK; recuperar contraseña OK; invitación desde `create-athlete` OK hasta entrar al portal, con la cuenta de prueba borrada después; `signUp` rechazado con "Signups not allowed for this instance" (422). La invitación desde `process-payment` se confirma con la primera alta real.
- ✅ `process-payment` con filtro `is_trial` y alta con mail en Auth deployada por Erika el 2026-11-02, con control de cruces sin filas.
- `supabase/functions/start-trial` y `supabase/tests/start-trial.sim.mjs` escritas en local, sin commit ni deploy. Simulación: 42 de 42, con Supabase simulado. ✅ `20261102_trial_intentos.sql` corrida y verificada por Erika el 2026-11-02 (tabla, índice y RLS). ✅ `start-trial` deployada por Erika el 2026-11-02 con `verify_jwt` OFF: desde `crossfit.html` un cuerpo vacío da la respuesta genérica y `trial_attempts` guardó el intento. ✅ Plan de prueba de CrossFit creado y cargado en `site_config` por Erika el 2026-11-02; la verificación del script dio las 7 líneas en OK. ✅ **Etapa 3 cerrada (2026-11-02):** Erika corrió `supabase/checks/etapa3_pruebas.md` en la base real, sin pagar: alta, reintento y mayúsculas con el mismo pending; cuenta existente y otro programa con respuesta genérica; sexto intento frenado (5 intentos, una sola `ip_hash`, un solo pending); checkout del plan de prueba correcto; formulario pago funcionando; limpieza en 0. En el formulario pago un mail quedó mal guardado por el autocompletado de Chrome; escrito a mano se guardó bien.

### 2026-11-02 — Fase 2, etapa 4: plan aprobado por Erika
- **`confirm-trial` hace todas las altas de prueba.** La llaman la página de regreso y el webhook; `process-payment` solo le pasa los avisos de suscripciones sin vincular de planes de prueba.
- **Identificación:** regreso con `preapproval_id` + id del pending; sin id, la página pide el mail del formulario; respaldo del webhook: pendings de prueba de las 2 horas previas, buscando cada mail en MP dentro del plan, y solo si exactamente uno coincide con esa suscripción. Nunca recencia.
- **Exige:** consulta a MP con `authorized` y plan de prueba del programa; sin vincular; creada después del pending y dentro de 2 horas; pending sin usar; `payer_id` presente y sin usar; mail sin perfil y sin cuenta en Auth. Lo demás queda para revisión.
- **Alta:** solo cuenta nueva, con `trial_status = in_trial` y fin = `next_payment_date`. Una prueba nunca reactiva ni modifica un perfil ni cancela una suscripción vieja. Acceso desde el lunes de esa semana. Doble suscripción: a mano.
- **Agregados:** tabla `trial_reviews` y reserva del pending, para que el regreso y el webhook no den el alta a la vez.
- **Sin revisión automática (decisión 2026-11-02):** el caso se guarda con el primer aviso y se considera pendiente si sigue abierto a los 30 minutos. Se reintenta en cada aviso de MP y al volver a la página. Responder error se descartó porque es el webhook de los alumnos y casi no ayuda.
- **Para la etapa 5 (Erika):** el formulario de prueba pide el mail dos veces y avisa errores típicos de tipeo (`gmail.co`, `hotmial`, etc.).
- **Para la etapa 6:** cancelar y cobro rechazado todavía usan la lógica normal. El primer cobro, al día 7, quedaría como `renovacion_automatica` porque `mpChargeType` solo acepta 3 días desde `subscription_start`: hay que marcarlo como alta.
- **Para la etapa 7, antes de abrir al público:** aviso diario solo si hay casos pendientes, por cron; registrar el cobro de una suscripción dada de alta a mano.
- **Prueba real:** suscripción al plan de 7 días con la otra cuenta de MP y un alias, `confirm-trial` llamada desde la consola, invitación y portal, cancelación el mismo día y limpieza.
- ⏳ **Escrito en local, sin commit, sin deploy y sin SQL corrido:** `supabase/functions/confirm-trial`, desvío en `process-payment`, `20261102_trial_revisiones.sql` y su rollback. Simulaciones: `confirm-trial.sim.mjs` 73 de 73, con 16 de 16 roturas a propósito detectadas; `process-payment` 52 de 52; pagos 21 de 21; `start-trial` 42 de 42. SQL en Postgres en memoria: 29 de 29, con pedidos en secuencia y sin concurrencia real. Nada probado todavía contra MP real.
- SQL y rollback aprobados por Erika el 2026-11-02, todavía sin correr. Pasos en `supabase/checks/etapa4_pruebas.md`. Sin secreto nuevo: `process-payment` se identifica ante `confirm-trial` con `SERVICE_ROLE_KEY`, que ya tienen las dos funciones.
- ✅ **Etapa 4 probada en real por Erika (2026-11-04), todo según `etapa4_pruebas.md`:** SQL corrido y verificado; `confirm-trial` y `process-payment` deployadas con Verify JWT OFF; suscripción real con MP personal y alias; regreso con `preapproval_id`; el webhook dejó el caso `sin_identificar` sin dar el alta; la confirmación con el id del pending dio el alta, cerró el caso y borró el pending; una sola invitación; portal OK; cancelación en MP reflejada en el perfil; limpieza en 0.
- Agregado a lo aprobado: límite de 20 pedidos por hora por IP en la página de regreso, porque cada pedido consulta MP con el token de todo el negocio. El camino por mail queda en 5.

### 2026-11-04 — Fase 2, etapa 5: plan aprobado por Erika (páginas de la prueba)
- **Alcance:** dos páginas nuevas, `prueba.html` y `prueba-regreso.html`. No se tocan funciones, landings ni el pago normal.
- **`prueba.html`:** explica la semana y el cobro posterior ("7 días gratis, después $X por mes; si cancelás en MP antes del día 7 no se cobra nada"), con el precio de la misma clave de `site_config` que verificó el plan. Campos: nombre, mail, repetir mail, teléfono opcional. Detección de typos de las landings + regla nueva: `gmail.` con cualquier terminación que no sea `.com`. Confirmación obligatoria "Te vamos a escribir a: …" (el autocompletado llena los dos mails con el mismo error) y casilla obligatoria del cobro. Llama a `start-trial`, guarda el id del pending en el navegador y va al checkout. Programa por la dirección (`?programa=crossfit`); por ahora solo CrossFit.
- **`prueba-regreso.html`:** lee `preapproval_id` + id guardado y llama a `confirm-trial`. Listo → "revisá tu mail (y spam), hasta 5 min". `retry` → reintenta sola ~5 veces en ~1 minuto; si no alcanza, mensaje de revisión. Sin id guardado → pide el mail del formulario, con detección de typos. Revisión → "Recibimos tu suscripción y la estamos revisando", con WhatsApp, sin decir "error". Sin `preapproval_id` → mensaje con WhatsApp.
- **Pixel:** `PageView` en las dos; `ViewContent`, `InitiateCheckout` y `Lead` en el formulario; `StartTrial` solo con el alta confirmada, una vez por suscripción. Nunca `Purchase` ni `hb_purchase`.
- **Sin enlazar:** sin links desde el sitio y con `noindex` hasta la etapa 8. El aviso "estás en tu semana de prueba" en el portal queda para la etapa 6.
- **Prueba:** primero en local con respuestas simuladas (cada estado, celular y escritorio, capturas); Erika revisa textos; commit/push con su OK (publica); prueba real con alias A (camino normal) y alias B (misma cuenta MP, sin id guardado → pide mail → revisión `payer_repetido`); cancelar y limpiar.
- ⚠️ **Requisito ANTES de la etapa 8 (abrir al público):** Erika revisa con su contador o abogado el texto del cobro automático y el botón de arrepentimiento (Ley 24.240). `prueba.html` tiene un lugar previsto para ese texto (bloque marcado `LEGAL`).
- ⏳ **Escritas en local, sin commit ni push (2026-11-04):** `prueba.html` y `prueba-regreso.html`. Probadas en el navegador con respuestas simuladas de `site_config`, `start-trial` y `confirm-trial` (simulador fuera del repo): validaciones, tipeo (`gmail.co`, `gmail.com.ar`, `gmial`, `hotmail.con`), mails distintos, casilla, confirmación, UTMs en el pedido, `hb_trial` guardado y sin `hb_purchase`, reintentos (2 y agotados = 6 pedidos), camino por mail con "probá de nuevo", sin `preapproval_id`, precio que no carga (botón bloqueado), `start-trial` con error o sin red, programa sin prueba. Pixel: `ViewContent` → `InitiateCheckout` → `Lead`; `StartTrial` una vez, no se repite al recargar; nunca `Purchase`. Sin desborde horizontal a 390 px. Capturas de 14 estados (celular y escritorio) enviadas a Erika para revisar textos. Falta: revisión de textos, push y prueba real con alias A y B.
- ✅ **Textos aprobados por Erika (2026-11-04)**, con un agregado: se puede cancelar **desde el perfil en el portal o en Mercado Pago** (en "Cómo funciona", "Qué incluye", nota del precio, casilla y página de alta). El botón del perfil ya aparece en la prueba (`subscription_status = active`) y `cancel-subscription` cancela en MP.
- **Pedidos de Erika para etapas siguientes (2026-11-04):**
  - **Etapa 6:** en el perfil del portal, conteo de la semana gratis (días usados y días que quedan, hasta `trial_ends_at`). Va junto con el aviso "estás en tu semana de prueba". Probar también la cancelación desde el perfil durante la prueba: acceso hasta el fin de la semana y sin cobro.
  - **También etapa 6 (decisión de Erika):** aviso el día 6 de que la semana gratis está por terminar, con un cron diario. Canal (push o mail) a definir según el pendiente de seguridad de `send-push` / `notifications`.
  - **Aviso del día 6 por mail con Resend (decisión de Erika, 2026-11-04):** mandarlo por **mail con Resend** (ya usado por `process-payment` y `update-athlete-email`, remitente `noreply@hbperformance.fit`) desde la función del cron, más el conteo visible en el perfil. No usar push por ahora: `send-push` no tiene autenticación y toma título y texto del pedido, así que sumarle un tipo nuevo agranda una puerta por la que cualquiera puede mandar avisos falsos a los alumnos. Además, el push solo llega a quien activó notificaciones. El arreglo de `send-push` / `notifications` sigue en su lugar de la lista de pendientes y no bloquea la etapa 6. La push queda como extra opcional cuando se resuelva ese pendiente.
- ✅ **Commit y push de las dos páginas (2026-11-04, `ee3bb35`), con OK de Erika.** Quedan publicadas sin links y con `noindex`. Pasos de la prueba real en `supabase/checks/etapa5_pruebas.md` (alias A camino normal, alias B misma cuenta de MP sin id guardado → `payer_repetido`, Pixel con "Probar eventos", cancelación y limpieza).
- ⚠️ **Prueba real, alias A (2026-11-04):** formulario, checkout y regreso funcionaron ("¡Listo!", alta dada). Pero **MP cobró $45.000 en el momento** (dinero en cuenta) y puso el próximo cobro a un mes: **no aplicó los 7 días gratis**. Causa probable, sin confirmar: la misma cuenta personal de MP ya había usado ese plan en la etapa 4 y MP da la prueba una sola vez por cuenta y plan. Se cancela y se devuelve. Parte C (alias B, misma cuenta) suspendida: MP también le cobraría.
- ⚠️ **Hueco encontrado:** `confirm-trial` dio el alta como prueba aunque MP no aplicó la prueba, porque el `payer_id` de la etapa 4 se borró en la limpieza. Resultado: `in_trial` con fin = próximo cobro (un mes). **Antes de la etapa 8:** si MP no aplicó la prueba (próximo cobro a más de ~8 días de la creación o sin `free_trial`), no dar alta de prueba y dejar el caso en revisión. Revisar también el texto "Hoy no se cobra nada" para quien ya usó la prueba. Dato real: el aviso del cobro llegó antes que la página (`trial_reviews` quedó con `charge_seen_at`) y la página dio el alta igual; otra señal a usar: caso con cobro visto = no dar alta de prueba.
- ✅ **Confirmado en real (2026-11-05), con otra cuenta de MP:** alias A **sin cobro** (MP aplicó los 7 días); alias B con la misma cuenta **cobrado en el momento** → MP da la prueba **una sola vez por cuenta y plan**. Nuestro lado con B: la página pidió el mail y mostró "Recibimos tu suscripción" (revisión), sin alta. Consecuencia: quien repite paga desde el día 1 y queda en revisión; hay que darle acceso a mano (admin, etapa 7) y avisarlo en el texto de `prueba.html`.
- ✅ **Etapa 5 probada en real por Erika (2026-11-05), según `etapa5_pruebas.md`:** páginas publicadas; tipeo, mails distintos, casilla y confirmación; checkout del plan de prueba; regreso con alta ("¡Listo!"); camino por mail con revisión `payer_repetido` (B), sin perfil ni invitación y con UTMs en el pending; sin `preapproval_id` y WhatsApp OK; Pixel sin `Purchase` y `StartTrial` solo con alta; ambas suscripciones canceladas y limpieza en 0. Alta de A con `trial_ends_at` a 7 días. Cobros de la cuenta repetida devueltos. **Pendiente antes de la etapa 8:** freno de `confirm-trial` cuando MP no aplicó la prueba o ya vio un cobro, y texto para quien ya usó la prueba.

### 2026-11-05 — Fase 2, etapa 5b: propuesta "opción A" (sin código, sin deploy, sin commit)
- ✅ **Aprobada por Erika el 2026-11-05**, incluidos: alta paga sin bloquear `payer_repetido` y `Purchase` con el precio. Primer paso: script de solo lectura `supabase/tests/mp-etapa5b.mjs`, escrito y probado con MP simulado (plazo con y sin prueba, `free_trial`, búsqueda de cuotas con éxito y con falla, pago devuelto). Sin commit; falta que Erika lo corra contra MP real.
- ✅ **Script corrido por Erika contra MP real (2026-11-05):** 4 suscripciones canceladas del plan. 2 con prueba: plazo 7,0 días y 0 cuotas. 2 sin prueba: plazo 30,0 días y 1 cuota `processed` de $45.000 cobrada en el mismo segundo de la creación, pago devuelto. `/authorized_payments/search` funciona (4 de 4). **La suscripción no trae `free_trial` ni en las que tuvieron prueba:** se detecta por el plazo y la cuota.
- ⏳ **Código de la 5b escrito en local, sin deploy ni commit (2026-11-05):** `confirm-trial` (plazo hasta 10 días = prueba, 20 o más = alta paga, en el medio `fecha_dudosa`; alta paga solo con primer cobro aprobado por `price_<programa>_ars` y registrado como `alta_nueva`; `payer_repetido` solo bloquea la prueba; cobro visto con prueba = `cobro_en_prueba`; `charge_seen` se anota y sigue identificando; respuesta pública con `paid` y `new`; una suscripción ya vinculada paga reintenta registrar su cobro). `prueba-regreso.html`: estado "¡Listo, ya tenés acceso!", `Purchase` con el precio o `StartTrial` solo si ese pedido creó el alta, una vez por suscripción (lista guardada con formato nuevo, compatible con el viejo). `prueba.html`: nota "si ya la usaste, Mercado Pago cobra la primera cuota al suscribirte". `process-payment` sin cambios.
- Simulaciones: `confirm-trial` 97 de 97 (24 casos nuevos, incluidos los 4 órdenes de llegada), 23 de 23 roturas a propósito detectadas; la simulación ahora marca como falla cualquier error inesperado. `process-payment` 52, pagos 21, `start-trial` 42, sin cambios. Páginas probadas en local con respuestas simuladas. Pasos en `supabase/checks/etapa5b_pruebas.md`.
- **Decisión de Erika (2026-11-05):** la prueba real de la 5b se hace junto con las pruebas reales de la etapa 8, **antes de abrir al público**. Hoy solo se deploya `confirm-trial` con control mínimo (simulaciones, versión anterior a mano, deploy con Verify JWT OFF y llamada vacía).
- ✅ **`confirm-trial` de la 5b deployada por Erika (2026-11-05)** con control mínimo: simulación 97 de 97, versión anterior (76c477a) a mano, `registerPaidCharge` presente, Verify JWT OFF, llamada vacía con la respuesta genérica. Prueba real pendiente para la etapa 8.
**Decisión de Erika:** si MP no aplicó la prueba y cobró la primera cuota, la persona se da de alta sola como **alumno pago normal**: sin `trial_status`, `access_from` = lunes de la semana del alta, pago `alta_nueva` en Pagos, mensaje propio en la página de regreso, sin `StartTrial`. Se mantienen todas las verificaciones de identidad; si no hay certeza, revisión y nunca recencia.
- **Detección (en `confirm-trial`, con datos de MP, nunca del navegador):**
  1. **Plazo hasta el próximo cobro** (`next_payment_date − date_created`). Con prueba ≈ duración de la prueba (1 a 7 días); sin prueba ≈ 1 mes (visto en real: 7 días vs. un mes). Hasta 10 días = prueba; 20 días o más = sin prueba; en el medio = revisión `fecha_dudosa`.
  2. **Sin prueba, el alta paga exige el primer cobro aprobado** de esa suscripción, buscado en MP (`/authorized_payments/search?preapproval_id=`), con monto igual al del plan. Cobro todavía en proceso = reintentar; rechazado = revisión `primer_cobro_rechazado`; sin cobro = reintentar y, si no aparece, revisión.
  3. **Contradicciones = revisión:** plazo de prueba pero con cobro visto (`cobro_en_prueba`).
- **Identidad:** las mismas verificaciones (pending, programa, ventana de 2 horas, mail sin perfil y sin cuenta en Auth, `payer_id` presente). Mail con cuenta = revisión: una prueba nunca reactiva ni modifica un perfil. **A decidir por Erika:** en el alta paga NO bloquear `payer_repetido` (paga precio completo, como en el checkout normal, donde una cuenta de MP puede pagar a varios alumnos). Sí se guarda el `payer_id`.
- **Alta paga:** invitación + perfil como cualquier alta (`subscription_status = active`, `subscription_start` hoy, `access_from` lunes, `mp_subscription_id`, `payer_id`, sin campos `trial_*`). `confirm-trial` registra el cobro como `alta_nueva` (bruto y neto de `/v1/payments`), con el `mp_payment_id` único para no duplicar.
- **Orden de llegada:**
  - **Página primero, cobro ya aprobado (lo más común):** alta paga + cobro registrado. El aviso del cobro llega después, encuentra el perfil vinculado y su registro se descarta por duplicado.
  - **Página primero, cobro en proceso:** la página reintenta ~1 minuto ("Estamos confirmando tu pago"). Si no alcanza, mensaje de revisión. Cuando llega el aviso del cobro, el webhook intenta identificar por el respaldo de mail; si no hay certeza, queda en revisión con el cobro visto, y una recarga de la página lo vuelve a intentar.
  - **Aviso del cobro primero (lo visto en real el 04/11):** hoy `charge_seen` deja el caso en revisión sin intentar nada. Cambia a: intentar identificar con el respaldo; si no hay certeza, revisión con `charge_seen_at`. Cuando vuelve la página con el id del pending, da el alta paga, registra el cobro (el aviso ya no se repite porque se respondió 200) y cierra el caso.
  - **Nunca vuelve a la página y el mail no coincide con su cuenta de MP:** queda en revisión con el cobro visto. Pagó: el alta a mano tiene que registrar el cobro (admin, etapa 7) y el aviso diario lo muestra.
- **Respuesta pública nueva:** `{ok:true, paid:true}` en el alta paga, y una marca de "alta nueva en este pedido" para los eventos del Pixel.
- **Página de regreso:** mensaje "Ya habías usado tu semana gratis, así que se cobró la primera cuota. Ya tenés acceso a tu portal." + aviso del mail y spam. **Pixel:** `Purchase` con el precio y `currency: ARS`, sin `StartTrial`, solo cuando ese pedido creó el alta y una vez por suscripción en el navegador. No se cruza con `pago-exitoso` (otro flujo). Lo mismo para `StartTrial`: solo con alta nueva en ese pedido (hoy se dispararía otra vez desde otro dispositivo).
- **`prueba.html`:** sumar a la nota del precio "La semana gratis es una sola vez por persona: si ya la usaste, Mercado Pago cobra la primera cuota al suscribirte." El checkout de MP muestra "7 días gratis" igual.
- **Etapa:** nueva **5b**, antes de la 6. Corrige lo que ya está publicado (hoy quien repite queda como prueba de un mes y su cobro sin registrar) y la 6 se apoya en esto para el primer cobro.
- **Prueba:** (0) script de solo lectura con el token en la terminal, sobre las suscripciones canceladas del 04 y 05/11: plazo con y sin prueba, `free_trial` en la suscripción y si `/authorized_payments/search` lista el cobro (no está documentado). Si no lo lista, frenar y repensar. (1) Simulaciones de `confirm-trial` y `process-payment` con los cuatro órdenes de llegada, cobro en proceso y rechazado, `fecha_dudosa`, `cobro_en_prueba`, mail con cuenta, y roturas a propósito. (2) Real: cuenta de MP que ya usó el plan → cobra → mensaje de alta paga, perfil sin prueba, `alta_nueva` en Pagos, un `Purchase` y ningún `StartTrial`; cancelar, devolver, limpiar. La prueba sin cobro con una cuenta nueva queda para la etapa 8 si no hay otra cuenta sin usar.
- **Para la revisión legal (antes de la etapa 8):** quien paga así puede pedir la baja con reembolso (botón de arrepentimiento).

### 2026-11-05 — Fase 2, etapa 6: propuesta (sin código, sin deploy, sin commit)
**Regla central:** todo lo nuevo actúa solo si el perfil vinculado a esa suscripción tiene `trial_status` = `in_trial` (o `charge_rejected`, para que avisos tardíos de una prueba ya cortada no caigan en la lógica de gracia). Hoy ningún alumno tiene `trial_status` (se verifica con SQL antes del deploy), así que para ellos la condición es falsa y el código que corre es el mismo de hoy.
- **Dónde entra en `process-payment`:** sin editar las líneas actuales. Se **insertan** dos desvíos que leen el perfil por `mp_subscription_id` y solo siguen otro camino si es de prueba: (a) en el aviso de cuota, después del "cobro en proceso → 503" y antes de la rama de cobro fallido/renovación; (b) al principio de la rama `cancelled`. Si el perfil no es de prueba, sigue el código de siempre, sin cambios. Si la lectura falla → 500 (MP reintenta), como cualquier lectura de la función hoy.
- **1. Primer cobro aprobado** (también aprobado con cuota en `recycling`): `trial_status = converted`, `trial_resolved_at = ahora`, pago `alta_nueva` explícito (no pasa por `mpChargeType`, que lo marcaría renovación porque `subscription_start` fue hace 7 días). Sigue `active`. Los cobros siguientes ya no son de prueba: rama normal → `renovacion_automatica`.
- **1b. Primer cobro rechazado:** sin gracia. Primero se corta en la base (`subscription_status = cancelled`, `subscription_end = ayer` en hora AR → el corte que ya existe en el portal y en `is_active_athlete()`; `trial_status = charge_rejected`, `trial_resolved_at`), después `PUT cancelled` en MP. Sin mail de "cobro fallido" de los alumnos. Si MP no cancela, se loguea `REVISAR PRUEBA` y cada aviso posterior de esa suscripción lo vuelve a intentar. Un cobro aprobado que llegue después del corte (carrera con un reintento de MP) se registra y se loguea para revisión a mano; no reactiva solo.
- **2. Cancelación durante la prueba:** desde MP (aviso `cancelled`) o desde el perfil (`cancel-subscription`): `subscription_status = cancelled`, `subscription_end` = fecha AR de `trial_ends_at`, `trial_status = cancelled`, `trial_resolved_at`. Acceso hasta el final de ese día; después corta el guard que ya existe. `cancel-subscription` ya calcula `subscription_end` con `next_payment_date`; solo se suma, con el mismo filtro `in_trial`, el cambio de `trial_status`.
- **Margen del cobro tardío:** una prueba `in_trial` **nunca se corta por fecha**; solo por eventos (cobro rechazado o cancelación). Si el cobro llega horas o días tarde, sigue con acceso. Las pruebas vencidas hace más de 24 h sin resultado van al aviso diario de la etapa 7.
- **3. Contador en el portal** (`dashboard.html`, solo si `trial_status = in_trial`): en Inicio "Te quedan X días de prueba (termina el dd/mm)", "Hoy es tu último día de prueba"; en Perfil → Mi suscripción, estado "Semana de prueba" con la fecha de fin. Prueba cancelada: el texto actual "Cancelada. Seguís con acceso hasta el …". Solo lee el perfil propio.
- **4. Mail del día 6 (Resend):** función nueva `trial-reminders`, llamada una vez por día por `pg_cron` + `pg_net` (10:00 AR). Elige `in_trial` con `trial_ends_at` entre ahora y 36 h y `trial_reminder_sent_at` vacío; manda el mail (fecha de fin, precio de `site_config`, cómo cancelar: perfil del portal o MP → Suscripciones) y marca `trial_reminder_sent_at`. Una vez por persona. Protegida con un secreto propio (`CRON_SECRET`, guardado en Vault para el cron); sin él responde 401. No usa push (decisión del 05/11).
- **SQL:** una columna `profiles.trial_reminder_sent_at` (queda protegida por la lista blanca) y el job de cron, con rollback (borrar el job; la columna se puede dejar).
- **Cómo se garantiza que las renovaciones no cambian:**
  1. **Simulación diferencial:** el mismo set de avisos (los 52 + 21 casos actuales y escenarios nuevos con perfiles sin prueba, `converted` y `cancelled`) contra el `process-payment` deployado hoy (`76c477a`) y el nuevo. Para todo perfil que no sea `in_trial`/`charge_rejected`, respuestas, base final, pagos y mails tienen que ser idénticos.
  2. Casos nuevos de prueba: cobro aprobado, aprobado en `recycling`, rechazado, rechazado con falla al cancelar en MP, avisos repetidos, cobro aprobado después del corte, cancelación por MP y por perfil, cobro tardío.
  3. Roturas a propósito: sacar el filtro de prueba (tiene que romper la diferencial), tipo de pago, corte, cancelación en MP, etc.
  4. Antes del deploy, SQL: `count(*) where trial_status is not null` = 0 → la rama nueva no puede tocar a ningún alumno actual.
  5. Después del deploy: en la próxima renovación real, log `Renovación (cobro recurrente OK)`, como en la etapa 4.
- **Cómo se vuelve atrás:** `process-payment` → pegar la versión `76c477a` (pestaña abierta durante el deploy) y deployar; `cancel-subscription` → su versión anterior del repo; cron → `select cron.unschedule(...)` del rollback; `trial-reminders` → borrarla; `dashboard.html` → revert del commit. Cada pieza se deploya por separado, `process-payment` último y solo con todo lo demás probado.
- **Prueba real:** con la de 1 día de la etapa 8 (aprobado, cancelación y, si se puede, rechazado). En la 6 solo controles mínimos y la observación de una renovación real.
- **Antes de escribir código (solo lectura):** pedirle a Erika la definición real de `is_active_athlete()` (la documentada usa `payment_failed_at` con 3 días, anterior a `payment_grace_until`) y confirmar que el corte por `subscription_end` funciona como está escrito. Si difiere, frenar.
- ✅ **Aprobada por Erika el 2026-11-05.** `is_active_athlete()` real confirmada: igual a la documentada (corta por `cancelled` + `subscription_end` anterior a hoy, y por `payment_failed_at` de más de 3 días). El corte de la prueba usa `cancelled` + `subscription_end`, así que funciona con ella.
- ⏳ **Código escrito en local, sin deploy ni commit (2026-11-05):** `process-payment` (dos desvíos insertados + `findTrialProfile`, `handleTrialCharge`, `handleTrialCancel`; una lectura fallida del perfil de prueba sigue el flujo normal para no cambiar ninguna respuesta de hoy), `cancel-subscription` (solo `in_trial`: fin = día AR de `trial_ends_at` + `trial_status = cancelled`), función nueva `trial-reminders` (secreto `CRON_SECRET`, reserva antes de mandar, desmarca si Resend falla, nombre escapado), `20261105_trial_aviso.sql` + rollback (columna `trial_reminder_sent_at`, job `hb-trial-reminders` 13:00 UTC con el secreto en Vault; no probado en Postgres en memoria porque no tiene `pg_cron`), `app/dashboard.html` (aviso en Inicio y estado "Semana de prueba" en Perfil, por días de calendario).
- **Simulaciones:** `process-payment-etapa6.sim.mjs`: **402 de 402 escenarios idénticos a `76c477a`** (6 perfiles sin prueba × 8 avisos × 2 planes × 4 fallas de la base, más reenvíos) y 21 de 21 casos de prueba; 21 de 21 roturas detectadas (incluido sacar el filtro de prueba o cambiar la renovación, la gracia o la cancelación normal). `cancel-subscription-etapa6.sim.mjs`: 10 de 10 (7 diferenciales contra `4bde149`). `trial-reminders.sim.mjs`: 20 de 20; 13 de 15 roturas (las 2 restantes sacan un control que está repetido en la reserva; sacándolo en los dos lados se detecta). Anteriores sin cambios: 52, 21, 97 y 42. Portal probado en local con un perfil simulado (prueba de 4 días, 1 día, último día, vencida, cancelada, convertida y normal). Pasos en `supabase/checks/etapa6_pruebas.md`.
- ✅ **Etapa 6 deployada por Erika (2026-11-05), pasos de `etapa6_pruebas.md` con el resultado esperado:** simulaciones OK; nadie con `trial_status`; portal publicado sin cambios visibles; `CRON_SECRET` + Vault, `trial-reminders` (401 sin secreto, 200 con `sent:0` desde el cron a mano), migración con columna, job y secreto; `cancel-subscription` (Verify JWT ON, 401 sin sesión); `process-payment` último, con cruces sin filas (Verify JWT OFF, `no-resource-id`). ⏳ Paso 18 (log de la próxima renovación real de un alumno): confirmar cuando ocurra. Prueba real de la prueba (cobro aprobado/rechazado, cancelaciones, contador, mail) en la etapa 8.

### 2026-11-05 — Fase 2, etapa 7: propuesta (sin código, sin deploy, sin commit)
**No toca `process-payment`, `confirm-trial` ni `cancel-subscription`:** todo es nuevo (vista del admin, dos funciones, SQL de permisos y un job). Los alumnos actuales no pasan por nada de esto.
- **1. Admin → 🧪 Pruebas** (vista nueva en `admin/index.html`):
  - **Números** del período elegido (por `trial_started_at`, selector de mes como Pagos): En prueba, Siguieron (`converted`), Cancelaron, Cobro rechazado y **conversión** = siguieron / (siguieron + cancelaron + rechazados). Más las altas pagas que entraron desde la prueba (MP no dio la prueba, 5b).
  - **Tabla de pruebas:** nombre, programa, inicio, fin, estado, días que quedan, si salió el mail del día 6 y WhatsApp. Filtro por estado.
  - **Para revisar** (arriba, con contador en el menú como Leads): casos de `trial_reviews` sin resolver, con el motivo en castellano ("La cuenta de MP ya hizo la prueba", "No pudimos identificar a la persona", etc.), si **pagó** (`charge_seen_at`), mail del formulario y fecha. También, calculados con SQL y sin tocar las funciones: pruebas `in_trial` vencidas hace más de 24 h sin resultado, y `charge_rejected` con un pago registrado después del corte.
- **2. Resolver un caso** con una función nueva `trial-admin` (Verify JWT ON, solo `role = admin`, mismo chequeo que `create-athlete`). Antes de cada acción muestra lo que dice MP de esa suscripción (estado, plan, si hay cobro, plazo) y pide confirmación:
  - **Dar el alta**: Erika elige el pending o escribe el mail. La función decide prueba o alta paga con las mismas reglas de la 5b (plazo y primer cobro) y registra el cobro como `alta_nueva` si hubo. **Reglas que no se saltean:** suscripción `authorized`, sin vincular, del plan de prueba, y mail sin perfil ni cuenta en Auth (si ya tiene cuenta, es una reactivación: va por las herramientas que ya existen). **Lo que Erika sí puede pasar por alto, con confirmación:** ventana de 2 horas, mail que no coincide y `payer_repetido`. Nunca por recencia: el alta es siempre para la persona que Erika eligió.
  - **Cancelar en MP** (prueba que no corresponde), sin tocar ningún perfil.
  - **Marcar resuelto** con una nota (ya se arregló por WhatsApp, era una prueba nuestra, etc.).
  - Esto cubre el pendiente "registrar el cobro de una suscripción dada de alta a mano".
- **3. Aviso diario a Erika** (función `trial-alerts`, mismo cron y mismo `CRON_SECRET` que el mail del día 6, 9:00 AR): **solo si hay algo**, un mail con cuántos casos sin resolver hay hace más de 30 minutos, cuántas pruebas vencidas sin resultado y cuántos pagos después del corte, con link a 🧪 Pruebas. Sin datos de alumnos en el mail. **A decidir por Erika:** a qué mail va (propuesta: clave nueva `alert_email` en `site_config`, editable desde Configuración).
- **4. Detalles en vistas existentes:** en Alumnos, etiqueta "En prueba · termina dd/mm" y filtro; en Leads, los pendings de prueba marcados "Prueba" (hoy aparecen mezclados con los del pago normal).
- **SQL:** policy de lectura de `trial_reviews` para admin (`get_my_role() = 'admin'`) y columnas `review_note` / `resolved_by`; las escrituras van solo por `trial-admin`. Job `hb-trial-alerts`. Con rollback.
- **Prueba:** simulaciones de `trial-admin` (solo admin, cada acción, reglas fijas, prueba vs. paga, cobro registrado una vez, idempotencia) y de `trial-alerts` (mail solo si hay casos, nunca con datos de alumnos); la vista del admin en local con datos simulados y capturas. Real: con la etapa 8, provocando un caso para revisión (alias con la misma cuenta de MP) y resolviéndolo desde el admin.
- **Rollback:** borrar `trial-admin` y `trial-alerts`, correr el rollback del SQL (saca policy y job) y revertir el commit del admin. Nada de lo existente depende de esto.
- **A la bitácora (no indispensable):** gráficos de evolución de la conversión, exportar a CSV, push al admin cuando entra un caso, y contar en 🧪 Pruebas las altas pagas que entraron por la prueba (hoy no se distinguen de un alta normal: haría falta marcarlas en el perfil).
- ✅ **Aprobada por Erika (2026-11-05), con un cambio:** el mail del aviso diario **no va en `site_config`** (lectura pública). Elegido: **secreto `ALERT_EMAIL` de Edge Functions**, que solo leen las funciones; se cambia desde el panel sin redeploy. Se descartó una tabla con RLS para admin porque suma una tabla, permisos y una pantalla para un dato que casi no cambia.
- ⏳ **Código escrito en local, sin deploy ni commit (2026-11-05):** `trial-admin` (Verify JWT ON, solo admin; `inspect` / `provision` / `cancel` / `resolve`; reglas fijas: `authorized`, plan de prueba, sin vincular, plazo claro, prueba sin cobros, paga con primer cobro aprobado por el precio, mail sin perfil ni Auth; el admin puede pasar ventana, mail distinto y `payer_repetido`; reserva el pending con `reservar_pending_prueba`; cancela solo suscripciones de prueba sin vincular), `trial-alerts` (CRON_SECRET, `ALERT_EMAIL`, manda solo si hay algo, sin datos de alumnos), `20261106_trial_admin.sql` + rollback (columnas `review_note` / `resolved_by`, lectura de `trial_reviews` solo admin, job `hb-trial-alerts` 12:00 UTC con el mismo secreto de Vault), `admin/index.html` (vista 🧪 Pruebas con tarjetas del mes, "Para revisar", tabla y modal de caso; pestaña "En prueba" y etiqueta en Alumnos; etiqueta "Prueba" en Leads).
- **Pruebas:** `trial-admin.sim.mjs` 40 de 40; `trial-alerts.sim.mjs` 15 de 15; 29 de 29 roturas detectadas (2 casos agregados al ver roturas no detectadas: token inválido y alta en otro plan con datos escritos). SQL en Postgres en memoria 11 de 11 (admin lee, alumno no ve nada, anon no puede, admin no escribe directo, `service_role` sí, rollback dos veces; sin la parte de `pg_cron`). Admin probado en local con datos simulados (capturas de la vista, los dos tipos de caso, Alumnos y Leads). No se pudo contar las altas pagas que entraron por la prueba sin marcarlas en el perfil: a la bitácora. Pasos en `supabase/checks/etapa7_pruebas.md`.
- ✅ **Pasos 1 a 9 de `etapa7_pruebas.md` hechos por Erika (2026-11-06), todos OK:** simulaciones, secreto en Vault, `ALERT_EMAIL`, `trial-alerts` (Verify JWT OFF) y `trial-admin` (Verify JWT ON) deployadas y con 401 sin clave, migración verificada (columnas, policy, anon sin lectura, los dos jobs) y aviso a mano con 200 `sent:false`. Commit y push del admin (paso 10) en 9eb1045.
- ✅ **Etapa 7 cerrada (2026-11-06):** pasos 11 y 12 OK (🧪 Pruebas sin avisos ni casos, Alumnos con la pestaña "En prueba", Leads igual). GitHub Pages tardó unos minutos en publicar. La prueba real de resolver un caso y del aviso diario va con la etapa 8.

### 2026-11-06 — Fase 2, etapa 8: propuesta con cuentas de prueba (REEMPLAZADA, ver la entrada siguiente)
**Prueba real de punta a punta, en 2 días seguidos.** No se cambia código: solo el plan en el panel de MP (1 día → 7 días) y pasos en un archivo `etapa8_pruebas.md`.
- **Cuentas de MP:** la personal de Erika (P) y la "otra cuenta" de la etapa 5 (O) **ya usaron la prueba en este plan** (MP la da una vez por cuenta y plan; editar los días no crea un plan nuevo). Hacen falta **2 cuentas nuevas** (N1 y N2), de personas que nunca se suscribieron a este plan. Los mails del formulario son alias de Erika, así las invitaciones le llegan a ella.

| Caso | Cuenta | Cobro |
|---|---|---|
| Prueba de punta a punta + primer cobro aprobado (`converted`), contador, mail del día 6, `StartTrial` | N1 (ideal desde el celular: cubre volver desde la app de MP) | $45.000 el día 2 |
| Prueba + cancelación desde el perfil (acceso hasta el día de fin, sin cobro) | N2 | $0 |
| Alta paga 5b automática (`Purchase`, `alta_nueva`) | P | $45.000 al suscribirse |
| Caso para revisar resuelto desde 🧪 Pruebas ("Dar el alta", paga) + aviso diario real | O | $45.000 al suscribirse |

- **Total cobrado: $135.000, todo devuelto** desde la cuenta de trabajo (cancelar cada suscripción y "Devolver dinero"). N2 no paga nada.
- **Cobro rechazado en real: no hay forma confiable.** Con dinero en cuenta sin saldo, MP puede intentar otro medio guardado o reintentar durante días (`recycling`), sin fecha fija; con una tarjeta sin fondos, MP puede rechazar la suscripción al validarla. Queda **cubierto por la simulación** (corte, `charge_rejected`, cancelación en MP, sin mail ni gracia, pago tardío) y por el aviso diario y 🧪 Pruebas cuando pase con un alumno real.
- **Cancelación desde MP durante la prueba:** necesitaría una tercera cuenta nueva. Queda en la simulación salvo que aparezca una N3 (opcional, sin costo).
- **Plan de 1 día:** se cambia en el panel de MP antes de las suscripciones del día 1 y se **vuelve a 7 ese mismo día**, apenas se suscriben N1 y N2 (las suscripciones ya creadas conservan su 1 día; así el plan público de 1 día dura solo unas horas). Verificación con `mp-plan-prueba.mjs` (opción 2: con 1 día, la línea "Prueba de 7 días" da NO con `frequency: 1`; al volver, las 7 líneas OK) y `mp-etapa5b.mjs` (N1 y N2 con plazo 1,0 día). Al editar el plan, MP manda un aviso que `process-payment` responde con 502 (pendiente Baja conocido): esperable en los logs.
- **Día 1:** controles (simulaciones, nadie en prueba, sin casos abiertos, precio) → plan a 1 día → N1 prueba completa (portal: "Te queda 1 día"/"Hoy es tu último día") → N2 prueba y cancelación desde el perfil → mail del día 6 corrido a mano (le llega a N1, no a N2; segunda corrida sin duplicar) → plan a 7 días y verificación → P alta paga 5b (pasos de `etapa5b_pruebas.md`) → O con el id borrado y un mail que no coincide → "Recibimos tu suscripción" → esperar 30 minutos → aviso diario a mano (llega a `ALERT_EMAIL`) → resolver desde 🧪 Pruebas con "Dar el alta" → cancelar y devolver P y O.
- **Día 2 (después de la hora del cobro de N1):** cobro aprobado → `converted` y `alta_nueva` en Pagos, sin aviso en el portal; 🧪 Pruebas con conversión 50 % (1 siguió, 1 canceló); N2 todavía con acceso (su día de fin es hoy) → cancelar y devolver N1 → limpieza. **Día 3 (opcional, 1 minuto):** N2 entra y ve "Tu suscripción venció".
- **Requisitos que NO bloquean esta prueba pero sí abrir al público:** revisión legal del cobro automático y del botón de arrepentimiento; paso 18 de la etapa 6 (Erika lo revisa con la próxima renovación); planes de prueba de Hybrid y Corredores (etapa 9).

### 2026-11-06 — Fase 2, etapa 8: LANZAMIENTO CONTROLADO (decisión de Erika, reemplaza la prueba con N1/N2)
- **Qué cambia:** no se hace la prueba con cuentas N1/N2 ni el plan de 1 día. La semana de prueba de CrossFit se abre a **3 a 5 personas reales de confianza**, cada una con su cuenta de MP, **después de la revisión legal**. Lo que iba a probar la etapa 8 (prueba completa, conversión, cancelación, mail del día 6, contador, casos para revisar, aviso diario) se observa con esas personas. El cobro rechazado y la cancelación desde MP siguen cubiertos por la simulación y se ven en 🧪 Pruebas si pasan.
- **Guía:** `supabase/checks/etapa8_lanzamiento.md` (sin datos reales). Parte A, checklist antes del primer link: texto legal aprobado y cargado en el bloque `LEGAL` de `prueba.html` (lo cargo yo, commit con OK), plan en 7 días con `mp-plan-prueba.mjs` opción 2, las 9 simulaciones, nadie en prueba ni casos abiertos, jobs del cron corriendo y aviso a mano con `sent:false`, funciones deployadas iguales al repo, paso 18 de la etapa 6, link con UTM `utm_source=lanzamiento` y qué decirle a cada persona. Parte B: qué mirar el día 0 (alta, 🧪 Pruebas, Alumnos, invitación, portal), el día 6 (mail y columna "Mail día 6") y el día 7-8 ("Siguió" + `alta_nueva` en Pagos + log, o canceló / cobro rechazado / vencida sin cobro). Parte C: qué hacer en cada momento (resolver desde 🧪 Pruebas, reactivación por las herramientas existentes, devolución, cancelar desde la cuenta de trabajo, contraseña temporal, cómo frenar todo y a qué versión volver). Parte D: etapa 9.
- **Etapa 9 (Hybrid y Corredores), para cuando Erika quiera:** hace falta código chico y deploy (script del plan por programa, ids en `site_config`, `start-trial` con los tres programas, `prueba.html` con los tres); `confirm-trial`, `process-payment`, `trial-admin`, `trial-reminders`, portal y admin ya los reconocen. Abrir al público (botones en las landings y sacar `noindex`) es una decisión aparte.
- ⚠️ Nota de la guía: un convertido que cancela **desde MP** cae en el pendiente ALTA (queda sin fecha de fin): hasta arreglarlo, se carga a mano desde el admin.
- Sin código, deploy ni commit.
- ⚠️ **Requisito ANTES del primer link (Erika, 2026-11-06):** los **botones de arrepentimiento y de baja que exige la Disposición 954/2025**, definidos después de la consulta legal (texto, dónde van y qué hacen). Se suma al texto legal del cobro automático.

### 2026-11-06 — Fase 2, etapa 9: propuesta (Hybrid y Fuerza para Corredores; sin código, sin deploy, sin commit)
**Decisión de Erika:** la etapa 9 va **antes** del lanzamiento controlado.
- **Qué ya está listo (no cambia):** `confirm-trial` y `trial-admin` ya aceptan `crossfit`, `hybrid` y `corredores` y usan `price_<programa>_ars`; `process-payment` reconoce los planes de prueba de los tres (`mp_trial_plan_*`); `trial-reminders` tiene los nombres de los tres; `prueba-regreso.html`, el portal y el admin ya los muestran. No hace falta tocar `confirm-trial`.
- **1. Planes de prueba con el script:** `mp-plan-prueba.mjs` pasa a pedir el programa (crossfit / hybrid / corredores) y arma nombre y claves con él: `HB Performance - Hybrid - 7 días gratis` y `HB Performance - Fuerza para Corredores - 7 días gratis`. Mismos candados: credencial oculta, lista cerrada de llamadas, un solo plan por programa (si `site_config` ya tiene `mp_trial_plan_<programa>` o el script ya creó uno, no crea otro), precio igual a `price_<programa>_ars` **y** al plan pago `mp_plan_<programa>` (si no coinciden, no crea nada), 7 días, regreso a `prueba-regreso.html`. El archivo de estado guarda un plan por programa; el de CrossFit que ya existe se sigue leyendo igual. Verificación (opción 2) por programa: 7 líneas OK. Después Erika carga los ids en `mp_trial_plan_hybrid` y `mp_trial_plan_corredores`. Precios hoy: Hybrid $45.000, Corredores $40.000. `mp-etapa5b.mjs` también pasa a pedir el programa (solo lectura).
- **2. Habilitar:** `start-trial` suma `hybrid` y `corredores` a su lista (hoy solo `crossfit`) → deploy. `prueba.html` suma los dos programas (nombre, página de vuelta `hybrid.html` / `fuerza-corredores.html` y clave de precio); links `?programa=hybrid` y `?programa=corredores`. Para Hybrid, una línea más en "Cómo funciona" o "Qué incluye": "Adentro del portal elegís el plan de 3 o 4 días." (a confirmar por Erika).
- **3. Hybrid sin variante (confirmado leyendo el código):** el alta de prueba crea el perfil con `program = hybrid` y `hybrid_variant` vacío, **igual que el alta paga de MP de hoy** (`process-payment` tampoco la carga). Al entrar, `dashboard.html` muestra la pantalla de elección (`showHybridChooser`) antes de cualquier contenido; la elección se guarda en `profiles.hybrid_variant`, que está en la lista blanca de lo que el alumno puede escribir; el trigger de la prueba solo protege columnas `trial_*` y `payer_id`. `is_active_athlete()` lo deja leer (está `active`). El aviso de días de prueba se arma antes de la pantalla de elección y queda en Inicio. Se verifica en local con un perfil simulado (Hybrid en prueba, sin variante) y en real con la primera persona de Hybrid.
- **4. Antes del primer link de cada programa:** script opción 2 con 7 líneas OK; ids en `site_config` (SQL); simulaciones nuevas y las de siempre (`start-trial` con los tres programas y uno desconocido; `confirm-trial` con alta de prueba de Hybrid y alta paga de Corredores a $40.000; `trial-reminders` con Corredores); deploy de `start-trial` y llamada vacía con la respuesta genérica; desde la consola, `start-trial` real con un alias por programa → `ok` con el `init_point` del plan correcto; abrir el checkout (nombre del plan, precio y 7 días) **sin suscribirse**; borrar esos pendings e intentos; `prueba.html?programa=hybrid` muestra $45.000 y `?programa=corredores` $40.000; y el mismo checklist de `etapa8_lanzamiento.md` (texto legal, botones de la Disposición 954/2025, nadie en prueba, avisos automáticos). El primer link de cada programa va a una persona de confianza.
- **Riesgo para los alumnos actuales: ninguno.** No se tocan `process-payment`, `confirm-trial`, `cancel-subscription` ni las landings. Si algo falla, se vuelve `start-trial` a la versión con solo CrossFit.
- ✅ **Aprobada por Erika (2026-11-06)**, con la línea de Hybrid sobre los 3 o 4 días.
- ⏳ **Código escrito en local, sin deploy ni commit (2026-11-06):** `mp-plan-prueba.mjs` pide el programa (nombre `HB Performance - <Programa> - 7 días gratis`, claves `price_/mp_plan_/mp_trial_plan_<programa>`, un plan por programa en el estado; el formato viejo con el plan de CrossFit se sigue leyendo; modo simulación solo con `HB_PLAN_SIM=1`); `mp-etapa5b.mjs` pide el programa; `start-trial` con `crossfit`, `hybrid` y `corredores`; `prueba.html` con los tres (Hybrid: "Adentro del portal elegís el plan de 3 o 4 días (más una corrida), y lo podés cambiar cuando quieras."). `confirm-trial`, `process-payment`, `trial-admin`, `trial-reminders`, portal y admin sin cambios.
- **Pruebas:** `mp-plan-prueba.sim.mjs` nueva, 11 de 11 (crear Hybrid y Corredores con su precio, precio distinto, sin plan pago, plan ya cargado, estado viejo de CrossFit, sin CREAR, programa inválido, otra cuenta, verificar 7 días y 1 día); `start-trial` 49 de 49 (+7: los tres programas, sin plan cargado, cambio de programa); `confirm-trial` 103 de 103 (+6: Hybrid de prueba sin variante, Corredores de prueba y paga a $40.000, monto distinto, otro programa, plan sin cargar); `trial-admin` 42 de 42 (+2); 11 de 11 roturas detectadas. Resto sin cambios: 52, 21, TODO OK, 10, 20, 15. En local: `prueba.html` de Hybrid ($45.000 y la línea), Corredores ($40.000, manda `program: corredores`) y CrossFit igual; portal de Hybrid en prueba sin variante: aparece la elección, se guarda `4`, pasa a `hybrid-4` y queda el aviso de días. Al reintentar el formulario con otro programa, `start-trial` reusa el pending y le cambia el programa: si la persona paga el plan del programa anterior, `confirm-trial` lo deja en revisión (`otro_programa`). Pasos en `supabase/checks/etapa9_pruebas.md`; `etapa8_lanzamiento.md` actualizado con los números nuevos de las simulaciones.
- ✅ **Pasos 1 a 9 de `etapa9_pruebas.md` hechos por Erika (2026-11-10), todos OK:** simulaciones; planes de prueba de Hybrid y Corredores creados con el script y cargados en `site_config` (en Corredores se había pegado medio id porque la terminal lo partió en dos renglones; corregido y verificado con 7 OK); `start-trial` deployada (Verify JWT OFF, respuesta genérica con cuerpo vacío). Commit y push (paso 10) en 82b9d47.
- ✅ **Etapa 9 cerrada (2026-11-10):** pasos 11 a 14 OK: las tres páginas con su precio (Hybrid con la línea de 3 o 4 días), cada formulario lleva al checkout de su plan con 7 días gratis (abiertos sin suscribirse) y limpieza en 0. Falta solo, antes del primer link de cada programa, el checklist de `etapa8_lanzamiento.md` (legal, Disposición 954/2025) y confirmar la elección de variante con la primera persona de Hybrid.

### 2026-11-11 — Escala RPE de Borg en los bloques: propuesta (sin código, sin deploy, sin commit)
**No toca pagos, la semana de prueba, SQL ni funciones.** Solo `admin/index.html` y `app/dashboard.html`.
- **Marca:** `[[rpe]]` dentro de `planning_blocks.content`, como los RM (sin columna nueva). Se reconoce sin importar mayúsculas ni espacios (`[[ RPE ]]`). Al copiar o pegar días y semanas viaja con el texto, igual que las marcas de RM.
- **Admin (editor de planificación):** al lado de "+ Vincular RM", un botón **"RPE"** que se prende y apaga por bloque. Prendido: agrega `[[rpe]]` en una línea al final del texto; apagado: borra la marca (todas, si hubiera más de una). Usa el mismo guardado automático del bloque. El botón muestra si está activo (dorado) y se actualiza si la marca se escribe o borra a mano en el texto.
- **Portal (`blockCardHtml`):** la marca no se ve en el texto (se saca antes de mostrarlo; si el bloque solo tenía la marca, no aparece la caja de texto vacía). Debajo del contenido y los ejercicios, un botón **"RPE"**. Abre un modal único, en HTML/CSS:
  - "RPE" grande en el amarillo de HB, con "Escala de esfuerzo percibido" al lado; la pregunta "¿Cuánto esfuerzo te pidió este bloque?";
  - 11 filas (0 a 10) con el color de fondo pedido, el número a la izquierda con "RPE" chiquito arriba y la descripción al lado; 9 y 10 con texto blanco, el resto oscuro;
  - pie "Escala de Borg CR-10 (Borg, 1982; Foster et al., 2001).";
  - se cierra con la X, tocando afuera o con Escape. En celular ocupa casi toda la pantalla y se puede desplazar si no entra.
  - Solo muestra la escala: no guarda nada.
- **Prueba en local:** servidor simulado (como en las etapas anteriores) con un día que tenga un bloque con RPE y otro sin. Revisar: el botón aparece solo en el bloque con RPE; la marca no se ve; el modal abre y cierra por las tres vías; el admin prende y apaga la marca y el botón refleja el estado. Capturas del modal y del bloque en celular (390 px) y escritorio, y del botón en el editor del admin.
- **Volver atrás:** revertir el commit (sin SQL ni deploy de funciones). Si ya hay bloques con la marca, después del revert el portal mostraría el texto `[[rpe]]`: antes de revertir, apagar el RPE en esos bloques desde el admin (o se borra la marca a mano).
- **Documentación:** `app/CLAUDE.md` (marca y modal) y esta bitácora.
- ✅ **Aprobada por Erika y escrita en local (2026-11-11), sin commit:** `admin/index.html` (botón "+ RPE"/"✓ RPE" en `.rm-linkbar`, helpers `hasRpeMark` / `addRpeMark` / `removeRpeMark` / `syncRpeToggle`) y `app/dashboard.html` (`visibleContent` saca la marca, botón "📊 RPE", modal `#rpeModal` armado desde `RPE_SCALE`). Probado en local con datos simulados: el botón aparece solo en los bloques con la marca (también `[[ RPE ]]` y un bloque que solo tiene la marca, sin caja de texto vacía); la marca no se ve; el modal tiene las 11 filas y se cierra con Escape, tocando afuera y con la X (tocar la tarjeta no lo cierra); en el admin el botón prende, apaga y se sincroniza si la marca se escribe a mano. Sin errores en la consola. Capturas en celular y escritorio enviadas. En celular, "Escala de esfuerzo percibido" quedó al lado de "RPE" en dos renglones.
- **Cambio pedido por Erika (2026-11-11):** en el admin no se ve ni se selecciona nada en el texto. El botón pasó a ser una **casilla "RPE"** por bloque; la marca `[[rpe]]` se sigue guardando al final del texto (sin SQL) pero el editor la oculta y la agrega o saca al guardar según la casilla. Probado en local: tildar, escribir con la casilla tildada, destildar, escribir la marca a mano (se saca del texto y se tilda) y "Vincular RM" con RPE activo (conserva la marca). El portal no cambió. Capturas del admin (celular y escritorio) actualizadas.
- ✅ Commit y push en f4ae135 (2026-11-11).

### 2026-11-11 — Selección múltiple en la biblioteca de ejercicios: propuesta (sin código, sin deploy, sin commit)
**Solo `admin/index.html`** (panel "+ Agregar ejercicio" del editor de planificación). No toca pagos, la prueba, SQL ni funciones.
- **Hoy:** tocar un ejercicio de la biblioteca solo completa nombre y link en el formulario; "Guardar ejercicio" vincula uno y cierra el panel.
- **Cambio:** en la lista de la biblioteca, tocar un ejercicio lo **tilda o destilda** (casilla a la izquierda) y el panel no se cierra. Arriba de la lista: "**3 seleccionados**", los elegidos en orden (1. …, 2. …) con una × para sacar cada uno, "Limpiar" y el botón "**Agregar 3 ejercicios**" (deshabilitado con 0). El formulario de nombre + link + "Guardar ejercicio" sigue igual para cargar uno que no está en la biblioteca. El menú ⋮ (editar, vincular RM, borrar) no cambia.
- **Orden:** la selección guarda el orden en que se tildó; destildar y volver a tildar lo pasa al final. Al agregar, se vinculan **de a uno, en ese orden**, cada uno con su nombre y su video de la biblioteca, y se marca su uso reciente.
- **Búsqueda:** la selección vive aparte de la lista, así que buscar, borrar la búsqueda o volver a "Usados recientemente" no la pierde; la lista muestra tildados los que ya estaban marcados. Se borra al agregar o con "Cancelar" (cierra el panel). Cada bloque tiene su propia selección.
- **Duplicados:** los ejercicios que ya están vinculados al bloque (mismo nombre, sin importar mayúsculas ni espacios, que es lo único que guarda `exercise_links`) aparecen como "✓ Ya en el bloque", sin casilla. Al agregar se vuelve a chequear contra el bloque, por si otro admin lo agregó: los repetidos se saltean y el aviso dice "Se agregaron 2 · 1 ya estaba en el bloque".
- **Si falla en el medio:** frena, quedan agregados los anteriores y siguen marcados los que faltan, con el aviso "Se agregaron 2 de 3. Probá de nuevo para los que quedaron marcados".
- **Orden en pantalla (a decidir por Erika):** hoy ni el admin ni el portal ordenan los ejercicios de un bloque: muestran el orden en que los devuelve la base, que en la práctica es el de carga pero no está garantizado. Agregar de a uno ya respeta el orden en la práctica. Para garantizarlo hace falta ordenar por fecha de carga al leerlos: una línea en el admin y **una línea en el portal del alumno** (solo el orden de la consulta, nada visible cambia). Recomendado sumarla; si no, queda solo el admin. **Decisión de Erika (2026-11-11): sumarla.**
- **Prueba en local:** admin simulado con biblioteca de ejemplo y un bloque que ya tiene un ejercicio: tildar 3 en distinto orden, buscar entre medio sin perder la selección, destildar uno, ver el ya vinculado como "✓ Ya en el bloque", agregar y ver los chips en el orden marcado; caso con falla a mitad. Capturas en escritorio y celular (lista con tildes y contador, y el bloque después de agregar).
- **Volver atrás:** revertir el commit. No hay datos nuevos: los ejercicios agregados son vínculos comunes, iguales a los de hoy.
- ✅ **Aprobada por Erika y escrita en local (2026-11-11), sin commit:** `admin/index.html` (casillas en la biblioteca, `libSelection`, `renderLibSel`, `toggleLibSelection`, `addSelectedExercises`; se sacó `pickFromLibrary`; `attachExercises` ordena por `created_at`) y una línea en `app/dashboard.html` (la consulta de `exercise_links` ordena por `created_at`). Probado en local con datos simulados: tildar en distinto orden entre búsquedas sin perder nada, volver a "recientes" con los tildados marcados, destildar y volver a tildar (pasa al final), quitar con ×, el ya vinculado como "✓ Ya en el bloque" sin poder marcarse, agregar 4 en el orden marcado y cierre del panel, falla a mitad (queda 1 agregado y 2 marcados), duplicado agregado por otro mientras estaba marcado (se saltea y avisa), "Cancelar" vacía la selección. Sin errores en la consola. Capturas en escritorio y celular enviadas. ✅ Confirmado por Erika con SQL (2026-11-11): `exercise_links` tiene `created_at`.

### 2026-11-13 — Cobros sin registrar después del arreglo A: diagnóstico y registro persistente de avisos
- **Problema:** con el arreglo A ya deployado, 3 cobros quedaron sin fila en `payments` (1 renovación, 2 altas con el perfil creado en el mismo minuto y la suscripción cancelada después). Ya cargados a mano. No hay logs de esas fechas.
- **Diagnóstico (por código, sin datos de MP):** en un alta paga, el cobro solo se guarda cuando llega un aviso de cuota (`subscription_authorized_payment`) con el pago en `approved`, o cuando `confirm-trial` lo encuentra. Cancelar después no lo impide: la rama de renovación busca por suscripción y no mira el estado. Quedan tres caminos sin guardar: (1) el aviso de cuota nunca llega o no se procesa; (2) llega con la cuota procesada pero sin `payment.status` o con un estado no contemplado: sigue de largo, responde OK y no deja `COBRO SIN REGISTRAR` (confirmado en simulación); (3) suscripción en 2 perfiles (sí deja el log). Los avisos `payment` se ignoran. Cuál fue en cada caso necesita consultas a MP y a la base.
- **Registro nuevo `mp_webhook_log`:** una fila por aviso, con ids de MP, estados, respuesta y resultado (`registrado` / `ya_estaba` / `cobro_sin_registrar` / `saltado` / `error`). Sin datos personales. Solo admin lee. Aditivo: no cambia ninguna respuesta (la simulación de etapa 6 da 402 de 402 escenarios idénticos). Si el SQL no está corrido, el registro falla en silencio.
- **Pruebas:** simulación de pagos 23 de 23 (resultado por aviso, sin mails, falla del registro sin efecto, cuota sin estado del pago), `process-payment.sim` 52 de 52, etapa 6 OK.
- **Propuesto, sin construir:** registrar también desde los avisos `payment` (solo pagos aprobados de una suscripción ya vinculada, sin altas) y el botón "Sincronizar con MP".
- ✅ **Hecho (13/11):** SQL corrido y `process-payment` deployado (ver la entrada siguiente).

### 2026-11-13 (b) — Deploy de process-payment, verificación de los cobros sin registrar y próximos pasos
**Deploys hechos (confirmados por Erika):**
- `20261113_mp_webhook_log.sql` corrido en el SQL Editor. Verificación: tabla = 1, rls = true, policies = 1.
- `process-payment` deployado desde el panel de Supabase con la versión del commit c4ae58a, que incluye el arreglo A (790066a) y el registro de avisos. Verificado que aparecen `approvedChargePending` y `recordWebhookResult`. Verify JWT sigue en OFF.
- Ya no queda nada pendiente de deploy de `process-payment`.

**Resultados de la verificación:**
- Contra MP: los 4 casos de cobros no registrados (A, B, C y D) tenían guardado el id de suscripción correcto. Se descarta "id mal cargado" como causa.
- Causa más probable: avisos solapados, avisos tempranos, cuota en `recycling`, o aviso de cuota que no llega o llega sin estado. No se pudo confirmar cuál en cada caso por falta de logs de esas fechas.
- No hay suscripciones repetidas en más de un perfil.
- Hay 18 pagos cargados a mano sin `mp_payment_id` (cargas viejas de suscripción MP). Para el futuro botón "Sincronizar con MP" hay que marcarlos como posibles duplicados.
- Pagos con monto de hasta $100: 0 filas. El plan de prueba técnica de la Fase 2 no contamina Ingresos.

**Tabla `mp_webhook_log`:** una fila por aviso de MP procesado: fecha, tipo y acción del aviso, ids de suscripción y de pago, estados del cobro, de la cuota y de la suscripción, respuesta dada a MP y resultado (`registrado` / `ya_estaba` / `cobro_sin_registrar` / `saltado` / `error`) con un motivo corto. No guarda mails ni nombres. Solo la leen los admin. Por ahora se consulta desde el SQL Editor:
`select received_at, event_type, preapproval_id, payment_id, charge_status, invoice_status, http_status, result, reason from mp_webhook_log order by received_at desc limit 50;`

**Pendientes / próximos pasos:**
- Probar con las renovaciones reales del 15/11 y el 17/11: si un cobro no aparece en Pagos, revisar `mp_webhook_log` y los logs de `process-payment` dentro de las 24 horas.
- Riesgo abierto: un cobro aprobado con la cuota en `recycling` se registra, pero puede marcarle un fallo de cobro a quien pagó. Observar si ocurre.
- Falta confirmar en MP (Tus integraciones → Webhooks) qué eventos están activados, en especial "Pagos", y si el pago trae el id de suscripción. De eso dependen la segunda vía de registro por avisos `payment` y el botón "Sincronizar con MP".
- Botón "Sincronizar con MP": propuesto, **no construido**. Diseño: buscar por cuenta en `/v1/payments/search` (60 días por defecto, paginado); clasificar sin guardar (ya registrado / faltante con perfil por suscripción / faltante sin perfil, que nunca se asigna por mail / plan de prueba técnica, excluido); marcar posibles duplicados contra las cargas sin `mp_payment_id` (mismo alumno, mismo monto, pocos días de diferencia); guardar solo lo que Erika tilde, con `ON CONFLICT (mp_payment_id) DO NOTHING`; no tocar vencimientos, gracia ni acceso; solo admin.
- Sin construir: bandeja de "pagos sin asignar" y aviso en el checkout de usar el mismo email que en MP.
- `update-athlete-email`: el código y el botón "✏️ Editar email" del admin están en el repo desde el 26/10 (14fcbc7). ⏳ Falta confirmar si la función está deployada en Supabase.

### 2026-11-15 — Finanzas y métricas del admin: propuesta por etapas (sin código, sin deploy, sin commit)
No toca la semana de prueba ni el portal. Solo la etapa 0a toca `process-payment`.
- **Diagnóstico de los bugs (por código):**
  - "Evolución de alumnos" sin bajas: la columna está fija en `N/D` (`renderEvolucion`); nunca se calculó. Ninguna tabla guarda la fecha de una baja: las cancelaciones desde MP dejan `subscription_end` vacío, una reactivación pisa `subscription_start`/`subscription_end` y "Eliminar" borra la fila. Además "Total activos" usa el estado de hoy (alguien que se fue no cuenta ni en los meses en que estaba) y "Altas" usa `profiles.created_at` (no ve reactivaciones; una prueba cuenta como alta el día que empieza).
  - "Alumnos más activos" en 0: lo más probable es el **tope de 1000 filas** de la API de Supabase: `select('*')` de `block_completions` sin orden ni paginado trae 1000 filas cualquiera, y faltan las del mes. El permiso no parece ser: el editor de planificación ya lee comentarios de todos los alumnos como admin y la regla `is_active_athlete()` deja pasar al admin. Para confirmar: `select count(*) from block_completions;` (más de 1000 = confirmado) y `select policyname, cmd, qual from pg_policies where tablename = 'block_completions';`.
- **Etapa 0:** (a) `process-payment` carga `subscription_end` al recibir la cancelación desde MP, sin pisar una fecha ya cargada; (b) tabla `subscription_events` (alta, reactivación, baja, prueba) escrita por un trigger en `profiles` que nunca bloquea, más una reconstrucción aproximada desde `payments`; (c) ranking calculado en la base con una función que respeta los permisos.
- **Etapa 1:** sección "Pagos" en la ficha del alumno (todos sus pagos de `payments`, total, y los cobros rechazados de `mp_webhook_log` de su suscripción).
- **Etapa 2:** tabla `expenses` (mes, publicidad u otro, concepto, monto), solo admin.
- **Etapa 3:** tablero con selector de mes y variación contra el mes anterior: ingresos, alumnos, publicidad y rentabilidad.
- **Limitaciones principales:** `payments.athlete_id` es ON DELETE CASCADE ("Eliminar" borra los pagos y baja los ingresos de meses pasados); no hay historial de precios (el MRR de meses viejos usa el precio de hoy); `payments` empieza el 2026-09-10; los UTM se borran con el pending, así que CAC y ROAS son del total, no por anuncio; PayPal y asesorías solo entran si se cargan a mano.
- ✅ **Decisiones de Erika (2026-11-15):** los pagos se conservan al eliminar un alumno; una baja cuenta en el mes en que termina el acceso; el tablero lleva filtro "Grupales / Todo". Etapa 0 aprobada, con "Dar de baja" + MP sumado como propuesta.
- **0c confirmado por Erika (2026-11-15):** `block_completions` tiene 3064 filas (tope de 1000 confirmado). El permiso del admin está bien. Hay dos policies de atleta duplicadas (anotado abajo, sin tocar).

### 2026-11-15 (b) — Finanzas, etapa 0: escrita en local (sin deploy ni commit)
- **0a `process-payment`:** en la cancelación de una suscripción (fuera de la prueba), además de `cancelled` carga `subscription_end` a quien no la tenga: `next_payment_date` de MP → último cobro de MP en `payments` + 1 mes (sin pasarse de mes) → ciclos desde `subscription_start` → hoy. Una fecha ya cargada no se pisa. Si falla leer o guardar → 500 para que MP reintente (antes respondía 200 aunque no se guardara). Logs `Baja desde MP` / `REVISAR BAJA`, sin mails. Helpers `cancelledAccessEnd` y `addMonthsStr`.
- **0b `20261115_finanzas_eventos.sql` (+ rollback):** tabla `subscription_events` (alta, reactivación, baja, baja anulada, inicio / conversión / cancelación de prueba), con fin de acceso. La llena un trigger en `profiles` que anota cualquier cambio de estado, venga de donde venga, y nunca frena el cambio del perfil (si falla, deja un aviso en el log de Postgres). La baja en dos pasos de 0a (estado y después fecha) y las correcciones de fecha actualizan la última baja. Si alguien vuelve antes de que termine su acceso, la baja queda anulada. Una prueba que no siguió no es baja, y si después paga cuenta como alta. Reconstrucción aproximada (solo con la tabla vacía): huecos de más de 40 días entre pagos = baja + vuelta; entrada = el día más viejo entre la creación del perfil y el primer pago; cancelados actuales = baja. Solo admin lee; nadie escribe desde el navegador; si se elimina un alumno, sus eventos quedan sin alumno.
- **0b admin:** "Evolución de alumnos" con Altas (nuevas · vuelven · pruebas), Bajas por mes de fin de acceso, Neto y Activos al cierre (línea de tiempo por alumno, sin pruebas en curso). Lee los eventos de a 1000.
- **0c `20261115_ranking_actividad.sql` (+ rollback):** función `admin_ranking_actividad(desde, hasta)`, con los permisos de quien la llama (el admin ve a todos, un alumno solo lo suyo, anon no puede), una fila por alumno con mes, histórico y última actividad. El mes pasa a contarse por día de Argentina (antes, UTC). El admin la usa en lugar de bajar toda la tabla.
- **0d `20261115_pagos_conservar.sql` (+ rollback):** `payments.athlete_id` admite vacío y queda sin alumno al eliminarlo. En 💰 Pagos se ve "Alumno eliminado". Anular el pago manual de un alumno eliminado lo borra sin tocar vencimientos.
- **Pruebas:** `process-payment-bajas.sim.mjs` nueva, 16 de 16 (contra la versión anterior pasan solo 4: los que no deben cambiar). `process-payment.sim` 52 de 52, pagos 23 de 23, etapa 6 `TODO OK`: la diferencial ahora reconoce el cambio buscado de 0a (363 idénticos + 39 con el cambio de la cancelación, 0 diferencias no buscadas). SQL en Postgres en memoria (PGlite, esquema mínimo desde la documentación): 40 de 40 (reconstrucción, cada regla del trigger, que nunca frena el perfil, permisos, pagos al eliminar, ranking con más de 1000 filas y en hora AR, los tres rollbacks dos veces). Admin en local con datos simulados: Evolución (números verificados a mano), ranking por mes e histórico, Pagos con "Alumno eliminado", anular ese pago, y los mensajes si falta el SQL. Captura en escritorio y celular (390 px, sin desborde de la página). No probado contra la base real ni MP real.
- `etapa8_lanzamiento.md`: suma la simulación nueva y actualiza los números. Pasos en `supabase/checks/finanzas_etapa0_pruebas.md`.

### 2026-11-15 (c) — "Dar de baja" que también cancela en MP: propuesta (sin código)
**Hoy:** "Dar de baja" en el admin solo cambia el perfil (`cancelled` + fecha). Si el alumno es de MP, la suscripción sigue viva y MP le cobra el mes siguiente: el cobro entra por la rama de renovación (se registra el pago) pero el alumno queda cancelado.
**Propuesta (sin cambiar nada más):**
- **Función nueva `admin-cancel-subscription`** (Verify JWT ON, solo admin con el mismo chequeo que `set-athlete-password`). Cuerpo `{ athlete_id, subscription_end }`. Lee el perfil; si tiene `mp_subscription_id`, consulta la suscripción en MP y, si no está cancelada, hace el mismo `PUT status: cancelled` que `cancel-subscription`. **Recién si MP canceló** (o ya estaba cancelada), guarda `cancelled` + la fecha elegida. Si MP falla, no toca el perfil y devuelve el error. Repetirla no hace daño: si ya está cancelada en MP, no vuelve a llamar. No acepta perfiles en prueba (`in_trial`): esos se resuelven desde 🧪 Pruebas. `cancel-subscription` (la del alumno) no cambia.
- **Admin:** el `prompt` de hoy pasa a un modal "Dar de baja": fecha de fin de acceso (por defecto hoy, como ahora) y, solo si el alumno tiene suscripción de MP, la casilla **"Cancelar también la suscripción en Mercado Pago (deja de cobrarle)"**, tildada por defecto, con el aviso de que no se puede deshacer (para volver tiene que suscribirse de nuevo). Al confirmar, un segundo paso: "Se cancela en Mercado Pago la suscripción de <nombre> y deja de cobrarle. ¿Confirmás?". Sin la casilla, o para alumnos manuales, hace lo mismo que hoy.
- **Después:** MP manda el aviso de cancelación; `process-payment` ve la fecha ya cargada y no la pisa (caso cubierto en `process-payment-bajas.sim.mjs`). El trigger anota la baja una sola vez.
- **Pruebas:** simulación de la función (solo admin, MP cancela, MP falla y no se toca el perfil, ya cancelada, sin suscripción, en prueba, repetida) y del admin en local. En real, con la próxima baja de un alumno de MP que lo pida.
- **Volver atrás:** revertir el commit del admin y borrar la función.
- ✅ **Aprobada por Erika (2026-11-15), tal como está descrita.**
- ⏳ **Escrita en local, sin deploy ni commit (2026-11-15):** `supabase/functions/admin-cancel-subscription` (Verify JWT ON; admin por JWT; rechaza admins, alumnos sin suscripción de MP y pruebas en curso; GET + PUT solo si no está cancelada; perfil recién después; si MP canceló y falla guardar → 500 con `mp_cancelled`, y el reintento no vuelve a cancelar; logs sin mails, `REVISAR BAJA` si MP canceló y no se guardó). `admin/index.html`: modal `#modalBaja` (fecha, casilla tildada solo con MP y sin prueba, aviso de que no se deshace, 2º paso de confirmación, error en el modal sin cerrar), `doBaja`; sin casilla o manual, el mismo update de antes. Si el aviso de MP llega entre el PUT y el guardado, `process-payment` pone su fecha y el admin la reemplaza con la elegida (el trigger actualiza la baja).
- **Pruebas:** `admin-cancel-subscription.sim.mjs` 25 de 25; 9 de 9 roturas a propósito detectadas (sin chequeo de admin, prueba, alumno vs admin, PUT o GET sin chequear, cancelar siempre, perfil antes que MP, sin control de filas, formato de fecha; esta última no se detectaba y se sumó un caso con año extendido). Admin en local con datos simulados: alumno de MP (casilla tildada, confirmación con nombre y fecha, "Volver", cancelación OK, sin update desde el navegador), alumno manual y casilla destildada (update directo, sin llamar a la función), prueba en curso (sin casilla, con aviso), MP falla (error en el modal, perfil igual), sin fecha. Capturas del modal y de la confirmación. Pasos en la Parte F de `supabase/checks/finanzas_etapa0_pruebas.md`.

### 2026-11-15 (d) — Finanzas: etapa 0 cerrada; etapas 1 y 2 escritas en local (sin deploy ni commit)
- ✅ **Etapa 0 cerrada y deployada (Erika, 2026-11-15):** SQL de pagos, ranking y eventos corrido con los resultados esperados; `process-payment` y `admin-cancel-subscription` deployadas; commit 44e2913.
- **Etapa 1 — Pagos en la ficha del alumno** (`loadPanelPayments`, solo lectura): todos sus pagos de `payments` (total neto y bruto, fecha del primero, lista con tipo, método, neto y programa si difiere del actual) y, si es de MP, los cobros fallidos de su suscripción actual en `mp_webhook_log` (rechazados o en reintento, uno por cobro). Editar o anular sigue en 💰 Pagos. Sin SQL.
  - Limitaciones: los cobros fallidos existen desde el 13/11/2026 y solo de la suscripción actual (si se resuscribió, los de la anterior no se ven); un cobro que falló y después entró figura en las dos partes.
- **Etapa 2 — Gastos:** `20261115_gastos.sql` (+ rollback): tabla `expenses` (mes = día 1, `publicidad` / `otro`, concepto de hasta 120, monto > 0), RLS una policy ALL solo admin, anon sin permisos. Vista 🧾 Gastos (debajo de 💰 Pagos): mes, total, publicidad y otros con el mes anterior, cargar / editar / borrar. Al guardar en otro mes, la vista salta a ese mes.
- **Pruebas:** SQL en PGlite 26 de 26 (correr dos veces, admin carga/lee/edita/borra, alumno/sesión sin perfil/anon no ven ni escriben, controles de mes, categoría, concepto y monto, re-correr conserva los gastos, rollback dos veces y volver a crear). Admin en local con datos simulados: ficha de alumno de MP (totales verificados a mano, el mismo cobro con dos avisos cuenta una vez, aprobados y otras suscripciones no aparecen), manual (sin cobros fallidos, programa distinto marcado), sin pagos, error al leer pagos o avisos, abrir dos fichas seguidas (queda la última); Gastos (totales y mes anterior, validaciones, cargar en otro mes, editar, borrar con y sin confirmar, mes vacío, tabla faltante). Capturas en escritorio y celular (390 px, sin desborde de la página; la tabla se desplaza dentro de su caja, como en Pagos). Sin errores en la consola. No probado contra la base real.
- Pasos en `supabase/checks/finanzas_etapa1y2_pruebas.md`. Sigue la etapa 3 (tablero), cuando Erika la apruebe.
- ✅ **SQL de gastos corrido por Erika (2026-11-15):** dos veces sin duplicar; permisos solo `authenticated`, sin `anon`. Commit a62345d.

### 2026-11-15 (e) — Admin: tres arreglos chicos (local, sin deploy ni commit)
- **Dashboard → "Activos por programa"** (antes "Por programa"): cuenta solo `subscription_status = 'active'`, el mismo criterio que "Alumnos activos por programa" de Métricas. La suma da igual que la tarjeta "Alumnos activos" (antes sumaba todos, incluidos los inactivos).
- **Alumnos:** al lado del filtro de programa, la cantidad del resultado: "N alumnos · pestaña · programa" (y la búsqueda, si hay). Combina pestaña (Activos, Inactivos, Todos, En prueba) × programa × búsqueda.
- **Tablas anchas:** barra horizontal fija abajo de la pantalla (◀ ▶ y un cursor dorado para arrastrar, o tocar la barra para saltar). Aparece sola cuando una `.table-wrap` de la vista activa se pasa de ancho y su barra propia queda fuera de la pantalla; se va cuando la barra propia ya se ve. Se ubica sobre el ancho de la tabla, queda por debajo de modales, ficha y menú. Sirve para todas las tablas del admin sin tocar cada una. Además, la barra propia de las tablas es más gruesa y dorada en escritorio.
- **Pruebas** (admin en local con 50 alumnos simulados, escritorio 1280 px y celular 390 px): suma del Dashboard = activos y igual a lo esperado por programa; los 12 cruces pestaña × programa (Todos / Corredores / Hybrid) contra la cuenta esperada y con búsqueda; barra fija: aparece en Alumnos, Pagos y Dashboard (celular) cuando la tabla es ancha, ◀ ▶, arrastre hasta el final, tocar la barra, mover la tabla mueve el cursor, se oculta al llegar a la barra propia y en tablas que entran. Sin desborde de la página ni errores en la consola. No probado en un celular real (el arrastre con el dedo usa los mismos eventos que el mouse).
- ✅ Commit e952268 (2026-11-15). Etapas 1 y 2 cerradas por Erika.

### 2026-11-15 (f) — Finanzas, etapa 3: tablero 💹 Finanzas (local, sin deploy ni commit)
- **Vista nueva 💹 Finanzas** (debajo de 📈 Métricas), solo lectura: selector de mes, filtro **Grupales / Todo** (por el programa de cada pago o evento), cuatro bloques y cohortes. Cada tarjeta: valor, detalle, variación vs el mes anterior (▲/▼ % · diferencia en su unidad; verde/rojo según si conviene que suba o baje; "≈ casi igual" si la diferencia redondea a 0) y un **?** con qué es / cómo se calcula / si sube / si baja, en lenguaje simple (en celular la tarjeta abierta ocupa todo el ancho).
  - **Ingresos:** cobrado (bruto), comisión de MP (solo pagos de MP con neto), te quedó (neto; sin neto = monto), ingreso mensual esperado (activos al cierre × precio personalizado o de Configuración; avisa los activos sin precio, p. ej. asesorías en "Todo"), pago promedio (bruto ÷ alumnos que pagaron).
  - **Alumnos:** altas (nuevas · vuelven · de la prueba), bajas (mes de fin de acceso, sin anuladas ni pruebas canceladas), crecimiento, activos al cierre (o a hoy), tasa de bajas (bajas ÷ activos el último día del mes anterior).
  - **Publicidad:** gasto (🧾 Gastos, sin separar por programa), costo por alumno nuevo (publicidad ÷ nuevas + pruebas convertidas), retorno (neto pagado en el mes por los que entraron ese mes ÷ publicidad), pruebas que pasan a pagar (mismo criterio que 🧪 Pruebas: empezadas en el mes, día AR; convertidas ÷ convertidas + canceladas + cobro rechazado).
  - **Rentabilidad:** valor de un alumno (neto por alumno ÷ tasa de bajas promedio de los últimos 6 meses con dato), valor ÷ costo, meses para recuperar, resultado (neto − publicidad − otros).
  - **¿Cuántos se quedan?:** cohortes de los últimos 6 meses con altas: % activo al cierre de los meses 1 a 5 (el mes en curso, a hoy).
  - Mes en curso: aviso de que se compara contra un mes completo. Mes futuro: "todavía no empezó". N/D cuando no se puede calcular. Lista de límites desplegable al final.
- **Datos:** lee `payments`, `subscription_events` y `expenses` de a 1000 (todas las filas), atletas y precios de `site_config`; avisa en amarillo lo que no pudo leer. Sin SQL nuevo.
- **Pruebas:** `supabase/tests/finanzas-tablero.sim.mjs` (toma el bloque `FIN-CALC` del admin real): 64 de 64 con un caso calculado a mano (nov y oct, Grupales y Todo, rentabilidad, cohortes, bordes: mes futuro, mes sin datos, sin publicidad, sin precios, enero contra diciembre, prueba en el límite UTC/AR). 12 de 12 roturas a propósito detectadas (una no se detectaba, comisión en pagos manuales, y se sumó un caso). Admin en local con 36 alumnos simulados y más de 1000 pagos: números cruzados con un cálculo aparte, paginado, filtro, ayudas, mes futuro y sin datos, gastos faltantes. Capturas en escritorio (1280 px) y celular (390 px, sin desborde). Sin errores en la consola. No probado contra la base real.
- Pasos en `supabase/checks/finanzas_etapa3_pruebas.md`.
- ✅ Commit bec1122 (2026-11-15); Erika lo revisó en el admin.

### 2026-11-16 — Métricas → "Alumnos más activos": selector Activos / Todos (local, sin deploy ni commit)
- Selector nuevo **Alumnos: Activos / Todos** al lado de Programa y Período. Por defecto **Activos** = con acceso hoy, con el mismo corte que el portal (`app/dashboard.html`): queda afuera solo quien está `cancelled` con `subscription_end` ya pasada. Entran activos, pendientes, cancelados con fecha de hoy en adelante y cancelados sin fecha (el portal también les deja entrar).
- En **Todos**, los que ya no tienen acceso llevan la marca "Ya no está". Se combina con Programa y Período; "Ver ranking completo" cuenta sobre el filtro. Los controles ahora pasan a otra línea en celular.
- **Pruebas** (admin en local, 8 alumnos simulados, uno por caso: activa, activa sin fecha, pendiente, cancelada hasta mañana, que termina hoy, sin fecha, vencida ayer, vencida hace un mes): Activos muestra 6 y Todos 8 con las 2 marcas; cruzado con Programa. Capturas en escritorio y celular (390 px, sin desborde de la página). Sin errores en la consola.
- ✅ Commit 369f0a0. **Corrección (2026-11-16, local, sin commit):** en producción Corredores daba 18 en Activos y en Todos, y Erika tiene 12 activos: entraban los pendientes y los cancelados sin fecha de fin. Nuevo criterio de **Activos** = `subscription_status = 'active'` (igual que la pestaña Activos de Alumnos) + cancelados con `subscription_end` de hoy en adelante. Afuera: pendientes (marca "Pendiente" en Todos) y cancelados sin fecha o vencidos ("Ya no está"). Probado: la regla con 8 casos y el admin en local con 6 alumnos simulados (Activos 3, Todos 6 con las marcas). Falta confirmar con los datos reales que Corredores da 12.
- Commit fa5e3fe: dio 17. La consulta de Erika (solo cantidades) mostró en Corredores 12 activos sin fecha, 1 cancelado sin fecha y 5 cancelados vigentes. **Decisión de Erika (2026-11-16):** los cancelados no cuentan aunque tengan acceso vigente (cancelaron y no vuelven). **Activos = solo `subscription_status = 'active'`**; en Todos, marca "Pendiente" o "Cancelado". Probado en local con esos mismos conteos: Activos 12, Todos 18 con 6 marcas "Cancelado". ✅ Commit d2fd49d; Erika confirmó 12.

### 2026-11-16 (b) — "Última entrada" al portal (local, sin deploy ni commit)
- **Pedido de Erika:** "Última actividad" del ranking solo mira bloques completados; quiere saber también si el alumno entra a la app aunque no marque nada. Hoy no se guardaba (el último inicio de sesión de Supabase no sirve: la sesión queda abierta semanas).
- **SQL `20261116_ultima_entrada.sql` (+ rollback):** columna `profiles.last_seen_at` (vacía para todos al empezar) y función `registrar_entrada()` (SECURITY DEFINER; solo el perfil de quien llama, solo alumnos, como mucho una vez por día de Argentina; anon no puede). La lista blanca de perfiles (20261102) impide que el alumno la escriba directo. No dispara el historial de altas y bajas.
- **Portal:** `registrarEntrada()` al abrir (antes de los cortes de acceso: si entra y ve "vencido", igual cuenta) y al volver a mirar la app (`visibilitychange`), con un recordatorio por día en `localStorage`. Si la función falla, se ignora y el portal sigue igual.
- **Admin:** columna "Última entrada" en Métricas → Alumnos más activos + nota. Por pedido de Erika, se sacó la columna "Última actividad" (último bloque completado): quedan Nombre, Programa, Bloques completados y Última entrada (el desempate interno sigue usando el último bloque). Si el SQL no está, lee los perfiles sin la columna y muestra "—". El alumno no ve nada nuevo.
- **Pruebas:** SQL en PGlite junto con la lista blanca y el historial: 22 de 22 (primera entrada, mismo día no reescribe, otro día sí, límite 23 h AR, anon, escritura directa bloqueada, solo el propio perfil, admin no se anota, sin sesión, no crea eventos, el admin la lee, el alumno sigue pudiendo editar su teléfono, re-correr, rollback dos veces). Portal: la función `registrarEntrada` sola con todo lo demás simulado, 7 de 7 (primera vez, mismo día, otro día, función inexistente, sin localStorage, sin alumno, error inmediato). Admin en local: con y sin la columna, 4 casos (entrena y entra, entra y no marca, no entra, marcó hace días); escritorio y celular sin desborde ni errores. No probado contra la base real ni con el portal completo en el navegador.
- Pasos en `supabase/checks/ultima_entrada_pruebas.md`.

### 2026-11-26 — process-payment: cobros que llegaban solo como aviso `payment` o con la cuota sin cobro (sin deploy)
- **Problema:** dos renovaciones aprobadas en MP (23/11 y 24/11) quedaron sin fila en `payments`, con el arreglo A y el registro de avisos ya deployados. Ya cargadas a mano. Patrón en `mp_webhook_log`: primero un aviso `payment` con el pago (saltado, `ignored-type:payment`); segundos después, 1 o 2 cuotas `scheduled` sin `payment.status` (saltado, `already_provisioned`). MP no volvió a avisar. En uno de los dos casos hubo además un 502 al consultar la suscripción y una cuota saltada por `no-preapproval-in-authorized-payment`.
- **Causa (código):** (1) los avisos `payment` se ignoraban; (2) una cuota sin cobro no es aprobada ni rechazada: sigue de largo hasta "suscripción ya vinculada" y responde 200 sin buscar nada; (3) si MP todavía no encuentra la cuota (404) o no trae la suscripción, responde 200 saltado; (4) una falla al consultar la suscripción daba 502 sin reintento interno.
- **Arreglo:**
  - **Avisos `payment`:** consultan el pago en MP. Si está aprobado, trae el id de suscripción y esa suscripción está en un solo perfil, se registra; la base no lo duplica. Pendiente o en proceso: todavía no. Sin suscripción conocida: queda en el registro. Si falla MP: 5xx.
  - **Cuota de una suscripción vinculada sin cobro:** busca en MP los cobros aprobados de los últimos 10 días que falten y los registra. Si la cuota ya venció y no aparece nada: 503 para que MP vuelva a avisar.
  - **Consultas a MP:** reintento interno corto en la cuota, la suscripción y el pago.
  - **Cargas manuales:** antes de registrar por las dos vías nuevas se descarta una carga manual sin número de operación del mismo alumno y monto a ±5 días.
  - **Registro de avisos:** resultados nuevos `registrado_por_pago` y `registrado_por_busqueda`; los 503 pedidos a propósito quedan como `saltado`.
  - **Sin cambios:** altas, estado, vencimientos, gracia, acceso y prueba.
- **Pruebas (solo simulación):** pagos 45 de 45, con 22 casos nuevos: los dos escenarios reales, payment y cuota en los dos órdenes sin duplicar, pago pendiente que después se aprueba, sin suscripción, suscripción sin perfil, dos perfiles, carga manual gemela, cobros viejos, cuota vencida y futura, fallas de MP con y sin reintento interno, prueba gratis y que no cambie estado, vencimiento ni gracia. Contra la versión deployada fallan 19 de los 22, incluidos los dos escenarios reales. `process-payment` 52 de 52, bajas 16 de 16, etapa 6 sin diferencias no buscadas.
- **Sin probar con avisos reales:** qué campo del pago trae el id de suscripción (si no viene, la vía `payment` deja todo como saltado y queda la búsqueda), qué devuelve la búsqueda de cuotas mientras MP no asoció el cobro, si `debit_date` viene en la cuota y cuántas veces reintenta MP después de un 503.
- ⏳ **Pendiente (Erika):** correr `20261126_mp_webhook_log_resultados.sql` y después deployar `process-payment`. Confirmar en MP que el evento "Pagos" esté activado en el webhook.

### 2026-11-26 (b) — Código de venta del bot de WhatsApp (`ref`) en el alta y los cobros (sin deploy)
- **Para qué:** el bot de ventas de WhatsApp asigna a cada chat un código V### y manda el link de pago; hasta ahora no sabía quién pagó. Ahora el link lleva `ref=V123` y el alta queda asociada a ese código.
- **Landings** (`fuerza-corredores`, `hybrid`, `crossfit`, `prueba`): bloque `HB-REF` lee `ref` del link (V + 3 a 8 dígitos, se pasa a mayúscula; otro formato se descarta) y lo recuerda en la visita. Las 3 grupales guardan el pending con `hbInsertPending`: con código y UTMs; si falla, sin código; si falla, sin UTMs (igual que antes). `prueba.html` lo manda a `start-trial`.
- **`start-trial`:** guarda el código en el pending de prueba con un update aparte; si falla (columna sin crear) solo se loguea y la prueba sigue. Un reintento sin código conserva el anterior.
- **SQL `20261126_ventas_ref.sql` (+ rollback):** columna `pending_subscriptions.sales_ref` con control de formato; tabla `sales_refs` (solo admin lee); trigger AFTER DELETE en el pending que la llena cuando el pending se usa para el alta (las tres funciones que lo borran lo hacen después de crear o reactivar el perfil); si falla, avisa y el borrado sigue. **No se tocó `process-payment`** (ni su cambio sin deployar de hoy).
- **Consulta del bot:** `ventas_por_ref(clave, desde, hasta)` por `/rest/v1/rpc` con la clave anon pública + una clave propia guardada como hash en `sales_ref_keys`. Solo POST, hasta 93 días, solo `ref, programa, fecha, tipo` (alta, prueba, cobro). Sin nombres, mails ni ids.
- **Decisiones:** el checkout es el del plan de MP (no se crea la preapproval por API), así que `external_reference` no se puede usar: el código viaja en el pending. Se eligió trigger en la base para no tocar `process-payment`. "cobro" incluye el primer cobro del alta: para contar compras usar `tipo = 'alta'` (y `'prueba'` para pruebas).
- **Pruebas (solo simulación):** SQL en PGlite 46 de 46 (formato, permisos de anon/alumno/admin, alta paga y de prueba, sin perfil, mail en dos perfiles, falla al anotar sin frenar el borrado, cobros desde el día del código, manuales afuera, clave y rango, VOLATILE, borrar perfil, rollback dos veces); 9 de 10 roturas a propósito detectadas (la otra, sacar el `on conflict`, no cambia el resultado). Landings 42 de 42 con los bloques reales de las 4 páginas. `start-trial` 66 de 66 (17 nuevos; 5 fallan contra la versión anterior, como debe ser).
- **Sin probar:** contra la base real (permisos por defecto de Supabase, PostgREST llamando la función), las páginas en el navegador (no se levantó un servidor local) y un alta real de punta a punta.
- ✅ **Deployado (Erika, 2026-11-26):** corrió `20261126_ventas_ref.sql`, creó la clave del bot (guardada en la carpeta del bot, no en el repo) y redeployó `start-trial` desde el panel de Supabase con el `index.ts` del repo, verify JWT en OFF. Desde el bot se verificó que `ventas_por_ref` responde con la clave real (0 altas y 0 pruebas hoy) y rechaza una clave incorrecta con "clave inválida". El bot ya agrega `&ref=V###` a los links. Falta verlo con la primera venta real con código.

### 2026-12-01 — 💹 Finanzas: "después de gastos" en la tarjeta del neto (local, sin commit)
- Pedido de Erika: ver en "Te quedó (neto)" lo que queda al descontar los gastos. Debajo del número va "después de gastos: $X (publicidad $Y · otros $Z)", o "sin gastos cargados en 🧾 Gastos". Es el mismo cálculo que "Resultado del mes" (neto − publicidad − otros); el número grande y su comparación no cambian. Ayuda del "?" actualizada.
- Solo texto de la tarjeta (fuera del bloque `FIN-CALC`): `finanzas-tablero.sim.mjs` sigue 64 de 64. Probado en local con datos simulados: con gastos, sin gastos y con gastos mayores al neto (muestra el negativo). Captura en escritorio.

### 2026-12-02 — Ebook "12 semanas en casa": landing, cobro único con MP y mail automático (local, sin deploy ni commit)
- **Para qué:** vender el PDF de Eka Prada Coach (Canva) a $15.000 ARS, pago único. Decisiones de Erika: cobra la cuenta de MP de HB y la página vive en hbperformance.fit.
- **Páginas:** `12-semanas.html` (estilo del ebook, rojo `#fa5246` y azul `#0a1726`, no el de HB): nombre y mail con la misma detección de typos, después Mercado Pago. `12-semanas-gracias.html` (back-URL, noindex) con el aviso de spam y del lector PDF; con `?estado=pendiente` explica el pago en proceso. Imágenes `images/ebook-12s-*.jpg` exportadas del Canva. Pixel: PageView, ViewContent, InitiateCheckout y Purchase con el monto (`localStorage.ebook_purchase`, dedupe por pestaña). UTMs a la orden.
- **`ebook-checkout`:** crea la orden en `ebook_orders` y una preferencia de Checkout Pro (`external_reference` = id de la orden, `notification_url` = `ebook-webhook`). El precio está en la función y en el texto de la landing: si cambia, cambiar los dos.
- **`ebook-webhook`:** con el id consulta el pago en MP (no confía en el aviso); si está aprobado, es de una orden, el monto alcanza y es en ARS, marca la orden pagada una sola vez y manda por Resend el mail con el PDF adjunto, el link firmado a Storage por 1 año y el link del grupo. Si el adjunto falla, manda solo el link; si el mail falla, devuelve 500 y MP reintenta. **No toca `process-payment`**, que saltea estos pagos porque no traen suscripción (`payment_without_subscription`).
- **El link del grupo va como secreto `EBOOK_GROUP_URL`**, no en el repo (es público). Tampoco está en la página de gracias.
- **Adelanto, no sesiones completas** (pedido de Erika, 2026-12-03): las muestras de Mes 1 y Mes 3 se ven recortadas (`.peek`: título y las dos primeras filas, con fundido). Arreglada la portada, que salía estirada (`img { height: auto }`).
- **Pruebas:** `supabase/tests/ebook.sim.mjs` 25 de 25 (solo simulación). La landing se vio en el navegador del panel, en ancho de celular; no se probó un pago real.
- **Para deployar:** 1) correr `supabase/migrations/20261202_ebook_orders.sql` (crea la tabla y el bucket privado `ebooks`); 2) subir el PDF exportado a Storage → `ebooks/12-semanas-en-casa.pdf`; 3) secreto `EBOOK_GROUP_URL`; 4) deployar `ebook-checkout` y `ebook-webhook` con verify JWT en OFF; 5) subir las páginas y las imágenes; 6) compra de prueba real con un monto chico o con la cuenta de Erika y revisar `ebook_orders` y el mail.
- También en el Canva: recuadro del 12 Semanas Club con el link en la bienvenida (pág. 2), aviso "¿no se abren los videos? → Adobe Acrobat Reader" en "Cómo usar el plan" (pág. 3), duración 40-60 min en portada y bienvenida, y portada de Mes 3 con las sesiones nuevas.

### 2026-12-08 — Ebook: videos renombrados y enlazados en el Canva
- **Drive:** un primer renombrado automático cruzó nombres; se volvieron todos a su nombre original y **Erika los nombró a mano** con la lista (88 videos, ids sin cambios). Hay 2 variantes con el mismo número: 09 Elevación de talones / a 1 pierna y 68 Skater / c/paso. No hay 61: "Patada lateral en 4 apoyos" no se filmó.
- **Links corregidos (2026-12-09, guardado en Canva):** se revisaron los 134 ▶ contra los nombres de Erika y se cambiaron 17 en 6 páginas. Todos apuntan a un video de la carpeta. "Talones a 1 pierna" (Mes 2 Sesión 1) usa la variante a 1 pierna. La patada lateral en 4 apoyos (Mes 2 Sesión 3) se dio de baja: en su lugar va "▶ Abducción 4 apoyos +" (video 80), con la nota "Rodilla a 90°, cadera quieta" y las mismas series. "68 Skater c/paso" no tiene ▶ propio (solo se nombra como opción sin salto).
- **Canva (guardado):** cada ▶ de las sesiones (págs. 7–20) enlaza a su video (`drive.google.com/file/d/<id>/view`). Como Canva acepta un link por cuadro de texto, las superseries se separaron en dos líneas ("Ejercicio A +" / "Ejercicio B"), y lo mismo los finishers.
- **Entrada en calor (pág. 3):** ahora dice "Hacé 2 vueltas de 10 repeticiones de cada ejercicio" y enlaza al Video 01 (el video muestra 1 vuelta de 3 repeticiones como demostración).
- **Carpeta de Drive compartida** con el enlace (Erika, 2026-12-09).
- **Portada:** queda la imagen que ya tenía (Erika probó una foto propia y prefirió la actual).

### 2026-12-09 — Ebook: PDF exportado y venta deployada
- **PDF:** exportado del Canva (A4, 4,6 MB). Adentro están los links a los 87 videos y el del grupo. No va en el repo: está en el bucket privado `ebooks` como `12-semanas-en-casa.pdf`.
- **Deploy (Erika, desde el panel):** SQL `20261202_ebook_orders.sql` corrido, PDF subido a Storage, secreto `EBOOK_GROUP_URL` cargado, `ebook-checkout` y `ebook-webhook` deployadas con verify JWT en OFF. Las dos responden. Antes se corrió `ebook.sim.mjs` (25 de 25).
- **Páginas:** `12-semanas.html`, `12-semanas-gracias.html` y las imágenes `images/ebook-12s-*` subidas con este commit.
- **Reel de anuncio con la biblioteca (2026-12-09, aprobado por Erika):** en el proyecto `hb-videos` (composición `ebook12-biblioteca`, `src/Ebook12/`), 9 cortes de 2 a 3 s con un mensaje de la oferta cada uno (gancho: "¿Querés entrenar en casa este verano? ¿Y no tenés elementos?") y cierre con la portada. 1080×1920, sin música (se agrega en Instagram). Para el link del anuncio usar `utm_content` para distinguir cada video.
- ✅ **Compra de prueba real hecha (Erika, 2026-12-09):** pago, mail con el PDF y el grupo, y la orden en la pestaña 📘 Ebook, todo bien.
- **FAQ de alimentación** (pedido de Erika): ya no sugiere que las asesorías la incluyen; dice que el plan no trae pautas y recomienda un nutricionista.
- **Pestaña 📘 Ebook en el admin** (pedido de Erika: aparte de los números de HB). Lee `ebook_orders`: ventas, recaudado (bruto), sin pagar, conversión, mails que no salieron (con el error), ventas por origen UTM y la lista de órdenes; período 30 días / este mes / mes pasado / todo. No suma en Finanzas, Pagos ni Métricas. Probada con una simulación de órdenes; no se vio en el navegador porque el admin pide la sesión de Erika.
- **Si se deploya con la CLI de Supabase:** siempre de a una función y por nombre (sin nombre sube también `process-payment`), y el SQL siempre por el SQL Editor, nunca `db push`.

### 2026-12-18 — CrossFit pasa a HBrox (antes "Hyrox"): card con cuenta regresiva (local, sin commit)
- **Decisión de Erika:** CrossFit no funcionó; desde el **1/1/2027** se vende **Hyrox** en su lugar.
- **Hecho (solo `index.html`):** la primera card de Programas pasa a "Hyrox" con la pastilla "Lanzamiento 1 de enero" sobre la foto, una descripción provisoria, una cuenta regresiva (días · horas · min · seg) al 1/1/2027 00:00 hora de Argentina y el link "Quiero que me avisen →" al WhatsApp oficial con mensaje cargado. Al llegar la fecha, la cuenta se oculta sola, la pastilla dice "¡Ya disponible!" y el link "Consultanos por WhatsApp →". Foto provisoria: la de CrossFit (no tiene texto). Probado en local en escritorio y celular (390 px, sin desborde, sin errores) y simulando la hora del lanzamiento.
- **Cambio (2026-12-21, pedido de Erika):** el programa se llama **HBrox**. Foto nueva `images/card-hbrox.jpg` (foto de Erika recortada a 1200×675, en color; las otras cards son blanco y negro con diagonal dorada). **Preventa del 28/12/2026 al 2/1/2027** (hora AR): antes del 28/12 la cuenta regresiva va al inicio ("Faltan para la preventa", link "Quiero que me avisen"); durante la preventa, al cierre del 2/1 a las 23:59 ("La preventa termina en", pastilla "Preventa abierta hasta el 2/1", link "Quiero la preventa"); después se oculta ("¡Ya disponible!", "Consultanos por WhatsApp"). Mensaje de WhatsApp: "Hola! 🔥 Quiero que me avisen de HBrox 💪" (sirve antes, durante y después de la preventa) (cambiado el 2026-12-21 a pedido de Erika; antes decía "Quiero info…"). Probadas las 4 etapas simulando la hora, escritorio y celular sin desborde ni errores.
- **Pendiente (próximos pasos con Erika):** página de info de HBrox (`crossfit.html` sigue igual y ya no se enlaza desde la card), imágenes propias, nombre y plan de MP (`mp_link_crossfit` / `price_crossfit_ars` en `site_config`, plan de prueba), y decidir qué pasa con los alumnos actuales de CrossFit y con `program = 'crossfit'` en la base, el portal, el admin y `process-payment`.

### 2026-12-22 — HBrox usa toda la estructura de CrossFit + preventa (local, sin commit)
- **Decisión de Erika:** no se crea un programa nuevo. Por dentro sigue siendo `crossfit` (slug, plan de MP, claves de `site_config`, planificación); solo cambia el nombre visible. Ella cambia nombre y precio en MP.
- **Preventa 28/12 al 2/1:** 50% off el primer mes, se cobra al suscribirse, arranca el 4/1 y se renueva el mismo día de cada mes al precio normal. Se aclara junto al precio y en el modal de pago.
- **MP (documentado):** cambiar el monto de un plan se aplica a TODOS los clientes, también los actuales. A favor: al subirlo el 3/1 los de la preventa pasan solos al precio normal. En contra: los alumnos actuales de CrossFit con cobro entre el 28/12 y el 2/1 pagan la mitad.
- **Hecho:** nombre HBrox en admin, portal, `prueba.html`, `prueba-regreso.html` y `trial-reminders` (⏳ sin deploy). `crossfit.html` pasa a HBrox con fotos nuevas (`hbrox-1/2.jpg`) y tres etapas por fecha (bloque `HBROX-PREVENTA`): antes, botón a WhatsApp; preventa, mitad de precio calculada en la página; después, precio normal. `price_crossfit_ars` NO se toca (lo usan Finanzas y la validación del cobro de la prueba). La card del inicio enlaza a la página desde el 28/12.
- **Pruebas:** landing-ref 42/42, finanzas 64/64, trial-reminders 20/20, start-trial 66/66, confirm-trial 103/103; página y card en local simulando cada fecha. Sin probar contra MP real.
- **Conteo (pedido de Erika):** la landing todavía no está armada, así que hasta el 28/12 `crossfit.html` muestra solo la cuenta regresiva y "Quiero que me avisen", sin contenido ni precio. El 28/12 se abre sola con lo que haya cargado: **el contenido real tiene que estar antes**. Sin publicar.
- **Contenido real cargado (2026-12-28, datos de Erika):** 5 días por semana, 2ª sesión opcional, 1:30 a 2 h, fuerza/potencia/resistencia, fechas de carreras híbridas de LATAM, elementos, sin levantamientos olímpicos complejos, experiencia previa recomendada, funciones del portal y preguntas frecuentes. Botón "Preventa: 50% off" en el hero que baja al precio. No se usa la marca HYROX. Probado en local (1280 y 390 px). Fotos de Erika y Gonza (trineo, remo, estocadas), sección de entrenadores, próximas carreras (31/1 Mar del Plata, marzo Buenos Aires) y respuesta para quien no tiene trineo o ski.
- ✅ **Publicado (2026-12-28):** Erika confirmó que **no hay alumnos activos de CrossFit**, así que el cambio de precio y nombre del plan no afecta a nadie. Checkout de MP visto antes de publicar: "HB Performance — HBrox", $22.500 por mes. Como MP dice "por mes", el modal aclara que es solo el primero. ⚠️ **El 3/1 hay que volver a subir el monto en MP.**
- **Entrenadores (2026-12-28, pedido de Erika, publicado):** la sección pasa a dos perfiles con foto propia, rol y credenciales (`hbrox-erika.jpg`; `hbrox-gonza.jpg` es de su Hyrox, con la sandbag). Datos: los que pasó Erika y los de las páginas de asesorías. `update` de `programs` corrido (1 fila).
- **Falta:** semana tipo (Erika la manda), deployar `trial-reminders`, primera alta real, y actualizar el bot de WhatsApp (otro repo) si nombra CrossFit. Pasos en `supabase/checks/hbrox_lanzamiento.md`.

### 2026-12-28 (b) — Compra de prueba de HBrox: cobro sin alta (✅ arreglado; el pago de prueba se devolvió y la suscripción se canceló)
- **Caso (prueba de Erika):** pago aprobado, sin alta, sin mail y sin pago en el admin. `mp_webhook_log`: `manual_required | sin perfil ni pending`. MP avisó bien. Causa: dos formularios de HBrox con mails distintos en menos de 15 minutos y el mail de la cuenta de MP no era ninguno de los dos, así que el sistema no adivina. No se resuelve solo después.
- **Riesgo en la preventa:** pasa lo mismo si dos personas compran casi juntas y una usa en MP otro mail que en el formulario.
- **Decisión de Erika:** un mail = un programa. Quien quiera dos, usa dos mails.
- **Arreglo en `process-payment`:** si compra otro programa con un mail que ya es alumno, el perfil pasa al programa nuevo (antes quedaba en el viejo), `access_from` = lunes de esta semana, se limpia `custom_price` y el mail lo dice. La suscripción vieja se cancela en MP recién después de guardar (ya era así). Vale también para asesorías.
- **Formularios de las 3 landings:** aviso de usar el mismo mail que en MP y de que reemplaza al programa anterior.
- **Pruebas:** process-payment 56/56 (4 casos nuevos), pagos 45/45, bajas 16/16, etapa 6 TODO OK, confirm-trial 103/103, landing-ref 42/42. No probado contra MP real.
- **`process-payment` con el cambio de programa: deployado por Erika (2026-12-28).**
- **Compra reconocida sin depender del mail de MP (✅ deployado y publicado 2026-12-28; falta una compra real):** Erika avisó que muchísimos pagan con otra cuenta. Función nueva **`confirm-payment`** (Verify JWT OFF): `pago-exitoso.html` le manda el `preapproval_id` con el que vuelve MP + el id del formulario guardado en el navegador (`localStorage.hb_pay`), o el mail del formulario si volvió en otro navegador. Verifica en MP (authorized, plan pago, creada hasta 24 h después del formulario), anota la suscripción en el formulario (`trial_claimed_by`, columna que ya existía: **sin SQL**) y le vuelve a pasar el cobro a `process-payment`, que busca primero por esa anotación. Un formulario anotado para otra compra no se usa por mail ni por recencia. Las 3 landings mandan el `id` del formulario; si la base no lo acepta, se guarda sin él.
- **Pruebas:** `confirm-payment.sim.mjs` 26/26 con las dos funciones reales (caso real, dos compras cruzadas, sin duplicar, otro navegador, cobro que tarda, etc.); process-payment 56/56, pagos 45/45, bajas 16/16, etapa 6 TODO OK, landing-ref 42/42; páginas en el navegador con respuestas simuladas. Sin probar contra MP real.
- **Link (pedido de Erika):** la página pasa a `hbrox.html`. `crossfit.html` queda como redirección y conserva `utm_*` y `ref`.
- **Segunda compra de prueba (2026-12-28):** MP devolvió a la página y `confirm-payment` reconoció el formulario (confirmado en real). El alta falló con 500 "Unable to validate email address: invalid format": el mail del formulario estaba mal escrito y la landing lo había aceptado. Se corrige el mail del formulario por SQL y MP reintenta solo.
- **Arreglo (✅ publicado):** las 3 landings sacan espacios y caracteres invisibles del mail y exigen el formato de Supabase (bloque `HB-MAIL`). `landing-ref.sim.mjs` 69/69. Pendiente: lo mismo en `prueba.html` y `start-trial`.
- **Compra de prueba completada en real (2026-12-28):** corregido el formato del mail, se creó la cuenta en HBrox, se registró el pago y salió la invitación, pagando con otra cuenta de MP. El mail corregido también estaba mal escrito (con formato válido), así que se cambió desde ✏️ Editar email y **llegó el mail de ingreso**. Circuito completo verificado en real; lista para anunciar.
- **Confirmar el mail (✅ publicado):** en las 3 landings, "Continuar" muestra el mail solo y en grande ("Tu acceso va a llegar a este mail… ¿Está bien escrito?": Corregir / Sí, ir a pagar) antes de guardar nada. `pago-exitoso.html` muestra a qué mail se mandó el acceso. Probado en el navegador con respuestas simuladas.
- **Días (pedido de Erika, 2026-12-28):** "5 días + 1 opcional por semana" en la página, la pregunta frecuente y la card del inicio. La segunda sesión opcional sigue igual.
- **Queda igual que antes:** quien paga y no vuelve a la página depende del mail de MP o de ser el único formulario de los últimos 15 minutos.

### 2026-12-28 (c) — Planificación en borrador hasta publicar (✅ admin publicado y SQL corrido por Erika, 2026-12-29)
- **Pedido de Erika:** planificar sin que los alumnos lo vean a medida que se carga, con "Publicar sesión" y "Publicar semana".
- **SQL `20261228_planificacion_borrador.sql` (+ rollback):** `planning_days.published` (default true: todo lo cargado sigue visible) y 3 policies RESTRICTIVE de SELECT (días, bloques, ejercicios): un borrador solo lo ve el admin. El portal no se toca.
- **Admin:** los días nuevos nacen con `published = false` (también al pegar un día o una semana). Vista día: barra de estado con "Publicar sesión" / "Pasar a borrador". Vista mes: borradores con borde punteado, botón "Publicar semana del … al …" debajo de la semana y opciones en los menús ⋮. Un día sin bloques no se publica. Editar un día publicado se ve al momento. Si falta el SQL, todo sigue como antes; si falla la conexión, no crea el día.
- No avisa a los alumnos al publicar.
- **Pruebas:** `planificacion-borrador.sql.sim.mjs` 19/19 en PGlite junto con `access_from`; admin con datos simulados en escritorio y celular. Sin probar contra la base real. Pasos en `supabase/checks/planificacion_borrador_pruebas.md`.

### 2026-12-28 (d) — Formulario de pago cortado en el celular
- **Problema (visto por Erika):** el formulario era más alto que la pantalla y no se podía deslizar: no se llegaba a "Continuar al pago".
- **Arreglo en las 3 landings y `prueba.html`:** el fondo del modal desliza (`overflow-y: auto`) y el cuadro se centra con `margin: auto`. ⚠️ No volver a `align-items: center`: corta lo que no entra. Textos más cortos (una sola nota) y menos espacio en ≤480px.
- Probado en 360×560, 390×700 y 360×420 (teclado abierto) emulados, no en un teléfono real.

### 2026-12-28 (e) — Referidos de HBrox, etapa 1 (✅ SQL corrido y publicado 2026-12-29; falta verlo con una compra real y cargar embajadores)
- **Pedido de Erika:** saber quién recomendó a cada persona, sin descuentos. Más adelante, comisión a embajadores: **15% de lo cobrado neto de MP, los primeros 6 meses de cada persona**.
- **Formulario de `hbrox.html`:** campo obligatorio "¿Quién te recomendó HBrox?": 4 opciones fijas (`instagram`, `erika`, `gonza`, `otro`) y los embajadores activos. `?ref=slug` se recuerda 30 días (`localStorage.hb_amb`) y preselecciona; la persona puede cambiarlo. También sirve con las opciones fijas (`?ref=erika`).
- **Convive con el bot de WhatsApp:** `?ref=V123` sigue siendo su código (`sales_ref`). Un slug no puede tener ese formato.
- **SQL `20261228_referidos.sql` (+ rollback):** `ambassadors`, `pending_subscriptions.referred_by`, `referrals` (una fila por alumno) y un trigger que copia el dato cuando `process-payment` borra el formulario usado. Se une a los cobros por `payments.athlete_id`. **Ninguna Edge Function se tocó.**
- **Criterios:** cuenta la primera recomendación de cada persona (si se va y vuelve, no cambia). Con varios formularios vale el unido a la compra; si no, el último. Si algo falla, la venta sigue sin el dato.
- **No cubre:** altas manuales, semana de prueba y quienes compraron antes de publicar esto.
- De paso, en `hbrox.html` los errores del formulario suben la vista para que se vean en el celular.
- **Pruebas:** `referidos.sim.mjs` 48/48 (process-payment y confirm-payment reales sobre PGlite, MP simulado), landing-ref 69/69, y la página en el navegador con respuestas simuladas. Sin probar contra la base ni MP reales. Pasos en `supabase/checks/referidos_etapa1.md`.

**Plan de las etapas siguientes (sin construir)**
- **Etapa 2 — portal del embajador:** rol `embajador` con login y un portal donde vea su link, sus referidos (solo nombre + inicial del apellido), estado activo o cancelado, meses pagados, comisión del mes y acumulada. Requiere vincular `ambassadors` con su usuario y una función en la base que devuelva solo esos datos: el embajador nunca lee `profiles`, `payments` ni `referrals` directo. Revisar que las reglas que hoy distinguen admin / athlete no le abran nada al rol nuevo.
- **Etapa 3 — vista de admin:** lo que se le debe a cada embajador por mes y botón "marcar como pagado". Guardar el monto al marcarlo, para que un cambio posterior no altere lo ya pagado. Sumar alta y edición de embajadores y corrección de un referido.
- **A definir con Erika antes de la etapa 2:** si los 6 meses son 6 cobros o 6 meses desde el alta; qué pasa con pagos devueltos; si una persona que ya había sido alumna cuenta; si un embajador puede recomendarse a sí mismo; altas manuales y semana de prueba.
- **Cuidado:** al eliminar un alumno, sus cobros quedan sin alumno y no se suman a la comisión (usar "Dar de baja"). Los cobros sin `net_amount` hay que completarlos a mano.

## Mantenimiento / pendientes
Lo que no bloquea la Fase 2 ni arriesga a los alumnos actuales. Una línea y su prioridad.
- Baja: copiar los UTM del pending al perfil en el alta (hoy se pierden al borrar el pending): permitiría CAC y ROAS por anuncio. Toca `process-payment`.
- Baja: guardar el historial de precios por programa, para que el MRR de meses pasados use el precio de ese momento.
- Baja: exportar el tablero de finanzas a CSV y gráficos de evolución.
- ✅ Resuelto (deployado 2026-11-15): "Dar de baja" del admin ahora puede cancelar también en MP. Falta verlo con la próxima baja real (paso 16 de `finanzas_etapa0_pruebas.md`).
- Baja: ficha del alumno → en "Últimos días con planificación" queda "Cargando…" si se vuelve a dibujar la ficha sin recargar (p. ej. tras "Editar email"); lo de antes, no lo cambió la etapa 1.
- Baja: gastos — "copiar los gastos fijos del mes anterior" y asignar publicidad a un programa (para rentabilidad por programa).
- Baja: el corte por cobro fallido (`payment_grace_until` vencido) no genera una baja en `subscription_events` hasta que MP cancela la suscripción. Si vuelve con una suscripción nueva, sí queda la reactivación.
- Baja: los alumnos manuales que dejan de pagar siguen activos hasta que se los da de baja en el admin: su baja cuenta con la fecha que se carga ahí.
- Baja: índice `block_completions (athlete_id, completed_at)` si el ranking se vuelve lento.
- Baja: `block_completions` tiene dos policies de atleta duplicadas ("Atleta ve y gestiona sus completions" y "Athlete gestiona sus completions", las dos ALL con `athlete_id = auth.uid()`). Sacar una cuando se revisen permisos; no cambia lo que puede hacer nadie.
- ✅ **Resuelto (etapa 0a de finanzas, deployada 2026-11-15; falta verlo con la próxima baja real desde MP, Parte E de `finanzas_etapa0_pruebas.md`). Antes era ALTA:** cuando un alumno cancela **desde MP**, `process-payment` pone `cancelled` sin `subscription_end`, y el portal e `is_active_athlete()` dejan acceso con `subscription_end` vacío. Confirmado el 05/11: 2 perfiles así (Erika los corrige a mano desde el admin con la fecha de fin real). Arreglo: que `process-payment` cargue `subscription_end` (`next_payment_date`) al recibir la cancelación de MP.
- Media: `is_active_athlete()` real (confirmado el 05/11) corta los datos por `payment_failed_at` a los 3 días, regla anterior a `payment_grace_until` (15 días de respaldo). Un alumno con el 1er cobro fallido ve el portal con el aviso de gracia, pero sin datos desde el día 4. Revisar junto con el punto anterior.
- Baja: si el aviso del cobro llega antes que la página de regreso, `process-payment` loguea `COBRO SIN REGISTRAR: primer cobro de una prueba sin vincular` aunque después `confirm-trial` lo registre. Cambiar el texto en el próximo deploy de `process-payment`.
- Media: si cambia el precio de un programa en `site_config`, hay que cambiar también su plan de prueba en MP (la página de prueba muestra el de `site_config`).
- Media: `create-athlete` da error si el mail ya existe en Auth sin perfil (el admin lo ve en pantalla).
- Baja: al cancelar o editar un plan, MP manda un aviso que `process-payment` trata como suscripción y responde 502 ("Preapproval not found"; visto el 01/11 con el plan de prueba cancelado). Hay que ignorar esos avisos con 200.
