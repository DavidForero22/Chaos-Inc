# Plan de auditoría de calidad web — Chaos Resources

Plan para auditar Chaos Resources con la guía [Web-Quality-Guide](https://github.com/DavidForero22/Web-Quality-Guide) (verificada el 2026-10-10). Cada punto lleva el identificador de la guía (`PRIV-02`, `WCAG 1.4.3`…) para consultar la ficha completa.

> Redactado el 2026-12-24 a partir del código de la rama `dev` (commit `8bc1f48`). Los hallazgos de la sección 3 salen de leer el código; hay que confirmarlos en la web desplegada durante la auditoría.

---

## 1. Perfil del proyecto

La guía pide clasificar el proyecto antes de usar la matriz ([README §4](https://github.com/DavidForero22/Web-Quality-Guide#4-cómo-usar-la-guía-en-tu-proyecto)).

| Aspecto | Valor para Chaos Resources | Consecuencia |
|---|---|---|
| **Sector** | `INF` (páginas de información: Cómo jugar, Saber más) + `UGC` parcial (nombres de usuario, personaje, perfiles públicos, denuncias entre jugadores) | Aplican las medidas de contenido de usuarios y moderación |
| **Pagos** | Ninguno: ni tienda ni suscripción | No aplica casi todo el bloque `COM` de cobros |
| **Menores** | No va dirigido a menores, pero un juego de cartas online puede atraerlos | `PRIV-13`/`PRIV-14` condicionales: fijar y declarar una edad mínima |
| **Región** | UE/España (servidor, autor e idioma) | Base: RGPD, LOPDGDD, LSSI-CE |
| **Naturaleza** | Proyecto de fin de ciclo (DAW), público y gratuito, sin actividad económica | Varias obligaciones legales son *condicionadas* y quizá no obliguen, pero se adoptan como buena práctica |
| **Datos personales** | Correo, nombre de usuario, contraseña (hash), cuentas de Google y Discord, IP y registros, historial de partidas | El RGPD aplica de lleno, sea o no comercial |
| **Stack** | SPA React + API Laravel + Reverb (WebSockets) + MySQL + Redis, Docker detrás de Caddy/Nginx | Afecta a SEO (SPA), cabeceras y rendimiento |

---

## 2. Aplicabilidad de las medidas

Leyenda: **Aplica** · **Parcial** (aplica con matices o a una parte) · **No aplica** (con el motivo).

### 2.1 Accesibilidad (`guia/01`)

| Medida | Aplica | Motivo / foco en este proyecto |
|---|---|---|
| ACC-01 Obligaciones legales | Parcial | Sin obligación legal clara (no es sector público ni empresa sujeta a la Ley 11/2023), pero se adopta **WCAG 2.2 AA** como objetivo |
| ACC-02 Declaración de accesibilidad | Parcial | No obligatoria; recomendable una página breve con el nivel alcanzado, las limitaciones conocidas (tablero) y un correo de contacto |
| ACC-03 Documentos descargables | No aplica | No hay PDF ni documentos descargables |
| WCAG 1.1.1 Contenido no textual | Aplica | Cartas, iconos de rol, logros, galería, gráficos ECharts, personaje dibujado en canvas |
| WCAG 1.2.1–1.2.5 Multimedia | No aplica* | No hay vídeo ni audio con información. *Revisar si Cómo jugar o la galería incluyen vídeos o GIF |
| WCAG 1.3.1 Información y relaciones | Aplica | Tablas de clasificación e historial, formularios, encabezados, listas |
| WCAG 1.3.2 Secuencia significativa | Aplica | Tablero con posiciones absolutas: el orden del DOM debe tener sentido |
| WCAG 1.3.3 Características sensoriales | Aplica | Instrucciones del tipo «la carta roja» o «a tu izquierda» |
| WCAG 1.3.4 Orientación | **Aplica (riesgo)** | El tablero obliga a girar el móvil (`OrientationWarning`). Hay que justificar que es esencial o dar una vista vertical |
| WCAG 1.3.5 Propósito de la entrada | Aplica | `autocomplete` en registro, inicio de sesión y perfil |
| WCAG 1.4.1 Uso del color | Aplica | Estrés, alcance, cartas jugables o no y roles no deben distinguirse solo por color |
| WCAG 1.4.2 Control del audio | Aplica | Sonidos Web Audio: ya hay volumen y «solo avisos»; comprobar que nada suena más de 3 s sin control |
| WCAG 1.4.3 / 1.4.11 Contraste | Aplica | Estética de cartón y papel: texto sobre texturas, sellos, tinta gris (`--ar-tinta-2`), bordes de controles |
| WCAG 1.4.4 / 1.4.10 / 1.4.12 Tamaño, reflujo, espaciado | Aplica | Páginas de libreta a 200 % y 320 px; el tablero es la excepción a documentar |
| WCAG 1.4.5 Imágenes de texto | Aplica | Logo, letreros del tablero y cartas con texto horneado en la imagen |
| WCAG 1.4.13 Contenido al pasar el puntero | Aplica | Tooltips de cartas, guía de iconos y ventajas |
| WCAG 2.1.1 / 2.1.2 Teclado y trampas de foco | Aplica | **Crítico en el tablero**: jugar, elegir objetivo, reaccionar y descartar sin ratón; modales con `useFocusTrap` |
| WCAG 2.1.4 Atajos de un carácter | Aplica | Revisar los 25 `keydown`/`onKeyDown` |
| WCAG 2.2.1 Tiempo ajustable | **Aplica (riesgo)** | Turnos de 60–120 s y ventanas de reacción. Excepción de «tiempo real» en multijugador: documentarla y avisar antes de que acabe |
| WCAG 2.2.2 Pausar, detener, ocultar | Aplica | Intro animada, avisos, anuncios y animaciones en bucle |
| WCAG 2.3.1 Tres destellos | Aplica | Efectos de ataque, sacudidas, `@keyframes blink`, aviso de turno en el título |
| WCAG 2.4.1 Evitar bloques | Aplica | Falta un enlace «Saltar al contenido» |
| WCAG 2.4.2 Titulado de páginas | Aplica | Hay un único `<title>` para toda la SPA |
| WCAG 2.4.3 / 2.4.7 / 2.4.11 Foco | Aplica | Orden, visibilidad (18 `outline: none`) y foco tapado por barras fijas |
| WCAG 2.4.4 Propósito de los enlaces | Aplica | Iconos sin texto, enlaces «aquí» |
| WCAG 2.4.5 Múltiples vías | Aplica | Barra de navegación + pie; comprobar que todas las páginas públicas son alcanzables |
| WCAG 2.4.6 Encabezados y etiquetas | Aplica | Un `h1` por página (`PageTitle`), jerarquía coherente |
| WCAG 2.5.1 / 2.5.2 / 2.5.7 Gestos, cancelación, arrastre | Aplica | Carrusel de la mano (`useHandCarousel`) y manejadores de puntero: alternativa de un solo toque |
| WCAG 2.5.3 Etiqueta en el nombre | Aplica | Botones con icono y `aria-label` distinto del texto visible |
| WCAG 2.5.4 Activación por movimiento | No aplica* | *Confirmar que no hay sensores de movimiento |
| WCAG 2.5.8 Tamaño del objetivo | Aplica | Cartas pequeñas, ranuras de ventajas, botones de icono en móvil |
| WCAG 3.1.1 / 3.1.2 Idioma | Aplica | `lang="es"` está; marcar frases en inglés (créditos, nombres de cartas en inglés si los hay) |
| WCAG 3.2.1 / 3.2.2 Cambios de contexto | Aplica | Selects o campos que navegan o envían solos |
| WCAG 3.2.3 / 3.2.4 Navegación e identificación coherentes | Aplica | Tres layouts (Libreta, Pared, Error) |
| WCAG 3.2.6 Ayuda coherente | Aplica | El contacto solo está en el pie; el tablero y la sala no tienen pie |
| WCAG 3.3.1–3.3.3 Errores y etiquetas | Aplica | Registro, inicio de sesión, crear sala, contraseña de sala, editar perfil, denuncia |
| WCAG 3.3.4 Prevención de errores | Aplica | Borrar cuenta, abandonar partida, acciones de administración (suspender, borrar) |
| WCAG 3.3.7 Entrada redundante | Aplica | Volver a escribir datos ya dados (p. ej. nombre de invitado) |
| WCAG 3.3.8 Autenticación accesible | Aplica | Permitir pegar y gestores de contraseñas; no hay CAPTCHA (bien) |
| WCAG 4.1.2 Nombre, función, valor | Aplica | Componentes propios: pestañas, menú (`role="menu"`), interruptores, cartas seleccionables |
| WCAG 4.1.3 Mensajes de estado | Aplica | Toasts, registro de partida, logros, turno: `aria-live` sin robar el foco |

### 2.2 Privacidad, cookies y comunicaciones (`guia/02`)

| Medida | Aplica | Motivo / foco |
|---|---|---|
| PRIV-01 Jurisdicciones | Aplica | UE/ES; documentar que no se dirige a EE. UU. ni a LATAM |
| PRIV-02 Política de privacidad | **Aplica — falta** | No existe. Responsable, finalidades, base jurídica, plazos (invitados 24 h), Google/Discord, alojamiento, derechos |
| PRIV-03 Minimización | Aplica | Revisar qué se pide y qué se guarda: IP, registros de sala, auditoría de administración, exportaciones |
| PRIV-04 Formularios de consentimiento | Parcial | No hay casillas de marketing; el registro debe enlazar a la política y, si se fija, a los términos |
| PRIV-05 Eliminación y derechos | Aplica | Existe `DELETE /users/{user}`: comprobar que el usuario puede borrarse a sí mismo desde la interfaz, qué se anonimiza y cómo pedir una copia de los datos |
| PRIV-06 / PRIV-07 Política y banner de cookies | Parcial | Solo cookies técnicas (sesión Sanctum, XSRF) y `localStorage` técnico → **no hace falta banner**, pero sí informar en la política. Google Fonts cambia esto (ver PRIV-09) |
| PRIV-08 SDK y terceros | Aplica | Google Fonts, OAuth de Google y Discord, `react-icons` (empaquetado, sin red), servidor de alojamiento |
| PRIV-09 Fuentes de Google en tu servidor | **Aplica — incumple** | `index.html` carga Kalam, Londrina Solid y Mrs Saint Delafield desde `fonts.googleapis.com` (envía la IP a Google) |
| PRIV-10 / 11 / 12 Session replay, Clarity, Meta Pixel | No aplica | No se usan. Volver a revisar si se añade analítica |
| PRIV-13 No pedir la edad | Aplica | No se pide (bien); declarar la edad mínima en términos y política (14 años en España, art. 7 LOPDGDD) |
| PRIV-14 Datos de menores | Parcial | Si se fija 14 años no hace falta consentimiento parental; dejarlo escrito |
| PRIV-15 / 16 Correo comercial | No aplica | No se envían boletines. Revisar si llegan a enviarse correos de recuperación o avisos |
| PRIV-17 Registro de tratamientos | Parcial | Particular sin empleados: no obligatorio en sentido estricto; hacer un registro mínimo de una página |
| PRIV-18 Brechas | Aplica | Procedimiento breve: a quién avisar (AEPD, 72 h) y cómo detectar un acceso indebido |

### 2.3 Consumo y comercio (`guia/03`)

| Medida | Aplica | Motivo |
|---|---|---|
| COM-01 Datos del negocio | Parcial | Sin actividad económica la LSSI no obliga; hace falta un **aviso legal** mínimo con el titular y el contacto |
| COM-02 Términos del servicio | Aplica | Plataforma con cuentas y contenido de usuarios: normas, suspensión, edad mínima, limitación de responsabilidad |
| COM-03 / 04 / 05 / 09 | No aplica | No hay cobros, renovaciones, devoluciones ni precios |
| COM-06 Patrones oscuros | Aplica | Borrar la cuenta tan fácil como crearla; nada de botones engañosos en invitado → registro |
| COM-07 Reseñas falsas | No aplica | No hay reseñas ni testimonios |
| COM-08 Afirmaciones sin fundamento | Parcial | Textos de Saber más y README («40 logros», cifras de rendimiento): que sean ciertos |
| COM-10 Contenido digital | Parcial | Servicio gratuito, pero se «paga» con datos: la ficha lo matiza; mantenerlo funcional y avisar de cambios |

### 2.4 Propiedad intelectual (`guia/04`)

| Medida | Aplica | Motivo |
|---|---|---|
| PI-01 Licencias de fuentes e imágenes | Aplica | Inventario de ilustraciones (cartas, logros, galería, fondos), fuentes, sonidos e iconos. Referencia a *Bang!*: es inspiración de mecánicas, sin usar su nombre comercial como marca propia ni su arte |
| PI-02 Avisos de infracción / DMCA | Parcial | No se suben archivos, pero hay texto libre (nombres): canal de aviso en términos |
| PI-03 Uso aceptable y moderación | Aplica | Ya hay moderación de nombres y denuncias: falta la política visible y el procedimiento de recurso |
| PI-04 Derechos de imagen | Parcial | Solo si alguna ilustración o captura muestra personas reales |

### 2.5 SEO (`guia/05`)

| Medida | Aplica | Motivo |
|---|---|---|
| SEO-01 / 02 Search Console e indexación | Aplica | Dominio `chaosinc.monolook.dev` |
| SEO-03 sitemap.xml | Aplica | Solo páginas públicas: `/`, `/rooms`, `/leaderboard`, `/how-to-play`, `/know-more` y páginas legales |
| SEO-04 robots.txt | Aplica | Hoy es `Allow: /` sin más: bloquear `/admin`, `/pruebas`, `/game`, `/profile` y las páginas de error; añadir `Sitemap:`. Revisar también `api.` (Laravel tiene su propio `robots.txt`) |
| SEO-05 Títulos y descripciones | **Aplica — falta** | Un solo `<title>` y `description` para todas las rutas |
| SEO-06 Canónicas | Aplica | `<link rel="canonical">` por ruta; evitar duplicados con y sin barra final |
| SEO-07 301 y 404 | **Aplica (riesgo)** | La SPA devuelve **200** en rutas inexistentes (`try_files … /index.html`): soft 404. Valorar `noindex` en `PageNotFoundPage` o una lista de rutas válidas en Nginx |
| SEO-08 Móvil | Aplica | Páginas de libreta adaptables; el tablero en horizontal no afecta al SEO |
| SEO-09 Datos estructurados | Parcial | `WebSite`/`VideoGame` en la portada: opcional |
| SEO-10 hreflang | No aplica | Interfaz solo en español |
| SEO-11 Enlazado interno | Aplica | Navbar y pie; enlazar Cómo jugar desde la portada |
| SEO-12 Favicon | Aplica — cumple | ICO, SVG y apple-touch-icon presentes; verificar que se sirven |
| SEO-13 Open Graph | Aplica — cumple | OG y Twitter Card completos; verificar con un depurador de vista previa |

### 2.6 Rendimiento (`guia/06`)

| Medida | Aplica | Motivo |
|---|---|---|
| REN-01 / 02 PageSpeed y Core Web Vitals | Aplica | Portada (con intro), Salas, Clasificación, Cómo jugar. INP crítico en el tablero |
| REN-03 Imágenes | **Aplica** | 9,2 MB en `public/`; 80 PNG y 16 JPG frente a 32 WebP; `extras/v02-game-ui.png` pesa 1,9 MB; `og-preview.png` 0,5 MB. Revisar `width`/`height` y `loading="lazy"` |
| REN-04 Caché, CDN y compresión | Aplica | Nginx: caché inmutable bien, pero `gzip_min_length 10240` es demasiado alto y no hay Brotli; Caddy delante ya comprime con zstd/gzip: comprobar qué llega al navegador |
| REN-05 Fuentes y JS de terceros | Aplica | Google Fonts bloqueante (también es PRIV-09); peso de ECharts y pusher-js en el bundle inicial |
| REN-06 Presupuesto y datos reales | Parcial | Fijar un presupuesto (JS inicial, LCP) y medirlo en cada versión |
| REN-07 Vídeo e incrustados | No aplica* | *Salvo GIF grandes en Cómo jugar o Saber más (pasarlos a vídeo o WebP animado) |
| REN-08 Índices de base de datos | Aplica | `game_users`, `friendships`, `user_discovered_cards`, `player_reports`, `admin_actions`, clasificación |
| REN-09 Consultas N+1 | Aplica | Recursos de historial, clasificación, amigos, dossier de moderación, analítica. Activar `Model::preventLazyLoading()` en desarrollo |

### 2.7 Diseño y UX (`guia/07`)

| Medida | Aplica | Motivo |
|---|---|---|
| UX-01 Acción principal clara | Aplica | Portada: «Jugar» frente a registrarse o entrar como invitado |
| UX-02 Design tokens | Aplica — avanzado | `archivo.css` ya define tokens; revisar colores y tamaños fijos fuera de ellos |
| UX-03 Estados de carga | Aplica — avanzado | Hay skeletons y loaders; revisar los estados vacíos y de error en cada vista |
| UX-04 Página de confirmación | Parcial | Equivalentes: tras registrarse, al crear una sala y el resumen de fin de partida |

### 2.8 Seguridad y operación (`guia/08`)

| Medida | Aplica | Motivo |
|---|---|---|
| SEG-01 HTTPS y cabeceras | **Aplica — falta** | No se envían `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` ni `frame-ancestors` en Nginx, Caddy ni Laravel. Cookies: `SESSION_SECURE_COOKIE` depende del `.env` |
| SEG-02 Secretos, accesos y MFA | Aplica | `.env` ignorado (bien); revisar el historial de git, las claves OAuth y de Reverb, y el MFA en GitHub, Coolify, VPS y cuentas de administración |
| SEG-03 Actualizaciones y vulnerabilidades | Aplica | `composer audit`, `bun audit`, Dependabot, imágenes Docker |
| SEG-04 Copias de seguridad | **Aplica (riesgo)** | Solo hay un `mysqldump` manual en `DEPLOYMENT`: automatizar, guardar fuera del VPS y **probar la restauración** |
| SEG-05 Disponibilidad, errores y registros | Aplica | Hay `/api/health`: conectar un monitor externo. Registros con `level ERROR` en Caddy; rotación y retención de logs de Laravel (también es PRIV-03) |

### 2.9 Post-lanzamiento (`guia/09`)

| Medida | Aplica | Motivo |
|---|---|---|
| POST-01 Probar formularios | Aplica | Registro, inicio de sesión, OAuth, invitado, crear y editar sala, contraseña de sala, perfil, denuncia, anuncios y moderación |
| POST-02 Revisiones periódicas | Aplica | Calendario de la sección 6 |
| POST-03 Enlaces rotos y contenido | Aplica | Enlaces externos del pie y de Saber más, imágenes de la galería |

---

## 3. Hallazgos previos (leyendo el código)

Puntos de partida ya detectados. Cada uno se confirma o se descarta en la auditoría.

| # | Hallazgo | Medida | Dónde | Gravedad |
|---|---|---|---|---|
| H1 | Fuentes cargadas desde Google (IP enviada a terceros, recurso bloqueante) | PRIV-09, REN-05 | `frontend/index.html` | Alta |
| H2 | No hay política de privacidad, aviso legal, términos ni normas de uso | PRIV-02, COM-01, COM-02, PI-03 | Rutas en `App.tsx`, `Footer.tsx` | Alta |
| H3 | No hay cabeceras de seguridad | SEG-01 | `docker/nginx.conf`, `docker/Caddyfile*` | Alta |
| H4 | Título y descripción iguales en todas las rutas | WCAG 2.4.2, SEO-05 | `index.html` (solo `useTurnAlert` cambia el título) | Media |
| H5 | Rutas inexistentes responden 200 (soft 404) | SEO-07 | `nginx.conf` + `PageNotFoundPage` | Media |
| H6 | `robots.txt` sin exclusiones ni sitemap; no hay `sitemap.xml` | SEO-03, SEO-04 | `frontend/public/robots.txt` | Media |
| H7 | Copias de seguridad manuales y sin prueba de restauración | SEG-04 | `DEPLOYMENT.es.md` | Alta |
| H8 | 18 reglas `outline: none/0`: comprobar que todas tienen sustituto `:focus-visible` | WCAG 2.4.7 | CSS Modules | Media |
| H9 | 37 `<img>` y solo 19 con `alt` literal (el resto puede llegar por props) | WCAG 1.1.1 | `frontend/src` | Media |
| H10 | `prefers-reduced-motion` solo en unos 10 archivos; la intro y las transiciones de página no lo respetan | WCAG 2.2.2, 2.3.1 | `src/intro`, `PageTransition` | Media |
| H11 | El tablero obliga a girar el móvil | WCAG 1.3.4 | `OrientationWarning.tsx` | Media (documentar) |
| H12 | Turnos con límite de tiempo | WCAG 2.2.1 | `useGameTimers`, `AutoEndTurnJob` | Media (documentar) |
| H13 | Imágenes pesadas en PNG (1,9 MB la mayor) | REN-03 | `frontend/public/extras`, `achievements`, `roles` | Media |
| H14 | `gzip_min_length 10240` deja sin comprimir respuestas de menos de 10 KB | REN-04 | `nginx.conf` | Baja |
| H15 | Mensaje de error equivocado: `password.max` dice «El correo electrónico…» | WCAG 3.3.1 | `RegisterUserRequest.php` | Baja |
| H16 | No hay tests en el frontend y muy pocos en el backend | POST-01, SEG-03 | `frontend/package.json`, `backend/tests` | Media |
| H17 | Falta el enlace «Saltar al contenido» | WCAG 2.4.1 | `NotebookLayout`, `WallLayout` | Media |

Puntos fuertes ya presentes: `lang="es"`, Open Graph completo, favicon, purga y anonimización de invitados a las 24 h, `throttle` en autenticación y API, cookies `HttpOnly` con `SameSite=lax`, foco atrapado en modales (`useFocusTrap`, `useDialogFocus`), control de volumen y «solo avisos», skeletons de carga, tokens de diseño, ningún rastreador ni analítica de terceros, sin CAPTCHA.

---

## 4. Herramientas

| Ámbito | Herramientas |
|---|---|
| Accesibilidad automática | axe DevTools, WAVE, Lighthouse (Accesibilidad), `eslint-plugin-jsx-a11y` |
| Accesibilidad manual | Solo teclado, NVDA + Firefox, VoiceOver en iOS, zoom al 200 % y 400 %, ventana de 320 px, Colour Contrast Analyser, bookmarklet de espaciado de texto (1.4.12) |
| Destellos | PEAT o revisión fotograma a fotograma de los efectos de ataque |
| Privacidad | Pestaña Red y Almacenamiento de DevTools sin sesión, Webbkoll |
| Seguridad | securityheaders.com, Mozilla Observatory, SSL Labs, `composer audit`, `bun audit`, gitleaks sobre el historial |
| Rendimiento | PageSpeed Insights, Lighthouse móvil, `rollup-plugin-visualizer`, Laravel Debugbar o Telescope en local, `EXPLAIN` en MySQL |
| SEO | Search Console, inspección de URL, validador de datos estructurados, depuradores de vista previa (Facebook, LinkedIn) |
| Enlaces | Lychee o linkinator |

---

## 5. Fases de la auditoría

Cada fase termina con una tabla en el informe (plantilla en la sección 7). Orden pensado para atacar primero lo legal y lo de mayor riesgo.

### Fase 0 — Preparación (½ día)

- [ ] Fijar el entorno auditado (producción `chaosinc.monolook.dev` y local con `docker-compose.yml`) y la versión (commit).
- [ ] Crear cuentas de prueba: invitado, registrado, con Google, con Discord y administrador.
- [ ] Hacer el inventario de páginas y estados: las 8 páginas de libreta, las 8 de error, la sala de espera, el tablero (turno propio, turno ajeno, reacción, descarte, muerte, fin de partida), el panel de administración y todos los modales.
- [ ] Copiar este documento en `docs/auditoria/informe-AAAA-MM-DD.md` para ir rellenando resultados.

### Fase 1 — Legal y privacidad (1–2 días) · `PRIV`, `COM`, `PI`

1. **Inventario de datos** (PRIV-03, PRIV-17): tabla con dato → dónde se guarda (MySQL, Redis, `localStorage`, logs) → finalidad → plazo → quién accede. Incluir `admin_actions`, `player_reports`, exportaciones de administración y los registros de sala (`RoomLogger`).
2. **Terceros** (PRIV-08): cargar la web sin sesión con la pestaña Red abierta y listar todos los dominios contactados. Esperado: solo el propio, `api.` y `ws.`. Hoy sale también `fonts.googleapis.com` y `fonts.gstatic.com` (H1).
3. **Almacenamiento local** (PRIV-06): listar cookies y claves de `localStorage`/`sessionStorage` (`game_token`, `user`, `userId`, ajustes, cartas vistas, `intro-vista`) y confirmar que todas son técnicas → no hace falta banner.
4. **Textos legales** (PRIV-02, COM-01, COM-02, PI-03, PRIV-13): redactar y enlazar desde el pie y desde el registro:
   - Aviso legal (titular, contacto, carácter académico).
   - Política de privacidad y cookies (puede ser una sola página).
   - Términos y normas de la comunidad (edad mínima, conducta, nombres, suspensión, denuncias y recurso).
5. **Derechos** (PRIV-05): probar de principio a fin que un usuario registrado puede borrar su cuenta desde el perfil, qué queda anonimizado en el historial, cómo se borran sus cuentas sociales vinculadas y cómo pedir sus datos (aunque sea por correo).
6. **Patrones oscuros** (COM-06): contar los pasos para crear y para borrar una cuenta; revisar el paso de invitado a registrado.
7. **Licencias** (PI-01): tabla de recursos (ilustraciones, sonidos, iconos, fuentes) con autor, licencia y prueba; página de créditos si alguna licencia exige atribución (ya existe `public/acknowledgments`).
8. **Brechas** (PRIV-18): un procedimiento de media página en `docs/`.

**Criterio de cierre:** sin peticiones a terceros no declaradas, los textos legales enlazados en todas las páginas con pie y el borrado de cuenta probado.

### Fase 2 — Accesibilidad (3–4 días) · `WCAG 2.2 AA`

Hacerla por **plantillas**, no página a página: Libreta, Pared, Error, Modal, Tablero, Administración.

1. **Pasada automática** con axe y WAVE en cada plantilla y modal. Corregir primero lo que se repite en componentes compartidos (`ModalLayout`, `Navbar`, `Card`, `Toast`).
2. **Teclado** (2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11): recorrer cada flujo solo con Tab, Mayús+Tab, Intro, Espacio, Esc y flechas:
   - Registro → crear sala → invitar → empezar.
   - En el tablero: robar, elegir carta, elegir objetivo, reaccionar a un ataque, descartar, terminar turno, abrir la información de una carta, abandonar.
   - Panel de administración: tablas, filtros, diálogos de confirmación.
3. **Lector de pantalla** (1.3.1, 4.1.2, 4.1.3): NVDA en las mismas tareas. Comprobar que se anuncian el turno, los ataques recibidos, los logros y los toasts sin mover el foco, y que las cartas tienen nombre, tipo y si se pueden jugar.
4. **Contraste** (1.4.3, 1.4.11, 1.4.1): medir los pares de tokens de `archivo.css` y el texto sobre texturas (cartón, corcho, papel). Revisar barras de estrés y alcance sin color.
5. **Zoom y reflujo** (1.4.4, 1.4.10, 1.4.12): 200 % y 320 px en las páginas de libreta y en los modales; aplicar el espaciado de texto.
6. **Movimiento y destellos** (2.2.2, 2.3.1): grabar los efectos de ataque y muerte y la intro; añadir `prefers-reduced-motion` global y una forma de saltar la intro (H10).
7. **Tiempo y orientación** (2.2.1, 1.3.4): decidir y documentar las excepciones del tablero (H11, H12). Mínimo: aviso sonoro y visual antes de que acabe el turno y una explicación en la declaración de accesibilidad.
8. **Puntero y objetivos** (2.5.1, 2.5.2, 2.5.7, 2.5.8): carrusel de la mano y cartas usables con un toque, objetivos de 24×24 px como mínimo.
9. **Formularios** (1.3.5, 3.3.1–3.3.3, 3.3.7, 3.3.8): `autocomplete`, errores junto al campo y anunciados, pegar contraseñas, mensajes correctos (H15).
10. **Estructura** (2.4.1, 2.4.2, 2.4.6, 3.2.3, 3.2.6): enlace de salto (H17), título por ruta (H4), un `h1` por vista y ayuda o contacto accesible también desde sala y tablero.
11. Publicar la **declaración de accesibilidad** (ACC-02) con el resultado.

**Criterio de cierre:** 0 errores de axe en las plantillas, todos los flujos completables con teclado y con NVDA, y las excepciones del tablero documentadas.

### Fase 3 — Seguridad y operación (1–2 días) · `SEG`

1. **Cabeceras** (SEG-01): medir con securityheaders.com y Observatory los tres dominios (web, `api.`, `ws.`). Añadir en Caddy (o Nginx) HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` y una CSP en modo `Report-Only` primero (permitiendo `api.`, `wss://ws.` y, mientras exista, Google Fonts).
2. **Cookies y CORS**: `SESSION_SECURE_COOKIE=true` y `SESSION_DOMAIN` en producción; revisar `config/cors.php` y `sanctum.stateful`.
3. **Autorización**: revisar `UserPolicy`, que `PUT/DELETE /users/{user}` no permita editar a otros y que las rutas de depuración exijan `IsAdmin` + `IsDebugRoom` (ya está). Probar IDOR en `/users/{user}/games` y en `/games/{game}`.
4. **Secretos** (SEG-02): gitleaks sobre el historial completo; rotar cualquier clave que haya estado en un commit; MFA en GitHub, Google Cloud, el portal de desarrolladores de Discord, Coolify y el VPS.
5. **Dependencias** (SEG-03): `composer audit`, `bun audit`, activar Dependabot y fijar las versiones de las imágenes Docker.
6. **Copias** (SEG-04): copia diaria automática de MySQL (y del almacenamiento de avatares, si lo hay) fuera del VPS, con retención definida; **restaurar una vez en local** y anotar el tiempo.
7. **Monitorización** (SEG-05): monitor externo sobre `/api/health` y sobre el WebSocket; rotación de logs de Laravel y plazo de conservación alineado con la política de privacidad.

**Criterio de cierre:** nota A en securityheaders, 0 vulnerabilidades altas sin justificar y una restauración probada.

### Fase 4 — Rendimiento (1–2 días) · `REN`

1. **Medir** (REN-01, REN-02) con PageSpeed en móvil las páginas públicas; guardar LCP, INP, CLS y peso total como línea base. Medir el INP del tablero con DevTools durante una partida.
2. **Imágenes** (REN-03): pasar a WebP o AVIF los PNG y JPG grandes (H13), dimensionarlos según el tamaño en que se muestran, poner `width`/`height` y `loading="lazy"` fuera de la primera pantalla. Reducir `og-preview.png` a menos de 300 KB.
3. **Fuentes** (REN-05): autoalojar las tres fuentes en WOFF2 con subset latino y `font-display: swap` (resuelve también H1).
4. **Bundle**: analizar con `rollup-plugin-visualizer`; cargar ECharts solo en perfil y administración y Echo/pusher solo cuando haga falta.
5. **Entrega** (REN-04): comprobar `Content-Encoding` real en el navegador (Caddy frente a Nginx), bajar `gzip_min_length` a ~1 KB y confirmar la caché inmutable de `/assets`.
6. **Backend** (REN-08, REN-09): `preventLazyLoading()` en local, recorrer historial, clasificación, amigos, galería y analítica con Debugbar; `EXPLAIN` de las consultas de la clasificación y de la analítica; añadir los índices que falten.
7. **Presupuesto** (REN-06): fijarlo por escrito (p. ej. JS inicial < 200 KB gzip, LCP < 2,5 s en 4G) y comprobarlo en cada versión.

**Criterio de cierre:** Core Web Vitals en «bueno» en las páginas públicas y ninguna N+1 en los endpoints listados.

### Fase 5 — SEO (½–1 día) · `SEO`

1. Título y descripción por ruta pública (H4): un componente o hook que actualice `document.title` y `meta[name=description]` (comparte la solución con WCAG 2.4.2).
2. `robots.txt` con exclusiones y `Sitemap:`; generar `sitemap.xml` estático con las rutas públicas (H6). Revisar que `api.` no sea indexable.
3. Soft 404 (H5): `noindex` en `PageNotFoundPage` como mínimo; mejor, que Nginx devuelva 404 en rutas desconocidas.
4. `canonical` por ruta; elegir una forma única para la URL (sin barra final).
5. Alta en Search Console, enviar el sitemap y revisar el informe de cobertura y de experiencia en la página.
6. Probar la vista previa al compartir (SEO-13) y, si se quiere, añadir JSON-LD `WebSite`/`VideoGame` (SEO-09).

**Criterio de cierre:** páginas públicas indexadas con su propio título, privadas excluidas y sin soft 404.

### Fase 6 — Diseño y UX (½ día) · `UX`

1. Portada: una acción principal clara (UX-01).
2. Buscar colores, sombras y tamaños fijos fuera de los tokens (UX-02): `grep` de `#[0-9a-f]{3,6}` en los CSS Modules.
3. Estados vacíos, de carga y de error en cada lista: salas, amigos, historial, galería, administración (UX-03).
4. Confirmaciones tras registrarse, crear una sala y terminar una partida (UX-04).

### Fase 7 — Verificación final y post-lanzamiento (½ día) · `POST`

1. Probar todos los formularios en producción (POST-01) con cada tipo de cuenta, incluidos los errores (correo repetido, contraseña corta, sala llena o cerrada).
2. Pasar un comprobador de enlaces por todo el sitio (POST-03).
3. Añadir tests mínimos que eviten regresiones: Feature tests de registro, inicio de sesión, borrado de cuenta y autorización de `/users/{user}`; en el frontend, `eslint-plugin-jsx-a11y` en el lint (H16).
4. Repetir las mediciones automáticas (axe, securityheaders, PageSpeed) y anotar el antes y el después.

---

## 6. Calendario de revisiones (POST-02)

| Frecuencia | Qué revisar |
|---|---|
| En cada versión | Lint con reglas de accesibilidad, `composer audit` y `bun audit`, Lighthouse de la portada, prueba de los formularios principales |
| Mensual | Monitor de disponibilidad, logs de errores, Search Console, alertas de Dependabot, que la copia de seguridad se haya hecho |
| Trimestral | Restauración de prueba, enlaces rotos, pasada de axe por las plantillas, cabeceras de seguridad, rotación de logs |
| Anual o al cambiar algo relevante | Textos legales, inventario de datos y de terceros, declaración de accesibilidad, licencias, estado de las normas en `guia/11` de la guía |

---

## 7. Plantilla del informe

Una fila por medida auditada. Estado: ✅ Cumple · ⚠️ Cumple en parte · ❌ No cumple · ➖ No aplica.

```markdown
| ID | Estado | Evidencia | Acción | Prioridad | Responsable | Fecha |
|---|---|---|---|---|---|---|
| PRIV-09 | ❌ | index.html pide fonts.googleapis.com | Autoalojar las 3 fuentes en WOFF2 | Alta | David | |
| WCAG 2.4.2 | ❌ | Mismo <title> en /rooms y /profile | Hook useDocumentTitle por ruta | Media | David | |
```

---

## 8. Orden recomendado y esfuerzo

| Orden | Bloque | Por qué primero | Esfuerzo |
|---|---|---|---|
| 1 | H1 + H2 + H3 (fuentes, textos legales, cabeceras) | Riesgo legal y de seguridad, cambios pequeños | 1–2 días |
| 2 | Copias de seguridad probadas (H7) | Una pérdida de datos no tiene arreglo | ½ día |
| 3 | Accesibilidad del tablero y de los modales | Es el núcleo del producto y lo más costoso | 3–4 días |
| 4 | Títulos por ruta, robots, sitemap, soft 404 (H4–H6) | Una sola solución sirve para SEO y para WCAG | ½–1 día |
| 5 | Imágenes, bundle y N+1 | Mejoras medibles, sin riesgo | 1–2 días |
| 6 | UX, tests y calendario | Consolidar y evitar regresiones | 1 día |

**Total estimado:** 8–11 días de trabajo para cubrir todas las medidas aplicables, con las de prioridad Alta resueltas en la primera semana.

---

## 8. Resultado (25 de diciembre de 2026)

Las siete fases están hechas sobre las imágenes de producción, en una copia local. No hay servidor: lo que depende de él está en la sección 9.

| Qué | Antes | Ahora |
|---|---|---|
| Accesibilidad automática (axe, 44 pantallas en ordenador y móvil) | — | 0 fallos |
| Lighthouse: accesibilidad, buenas prácticas y SEO (4 páginas) | — | 100 en las tres |
| Peso de la portada en el móvil | 930 KB | 523 KB |
| LCP de la portada, con red y procesador frenados | 3,1-3,6 s | 2,6 s |
| Páginas inexistentes | Respondían 200 | Responden 404 |
| Pruebas automáticas del backend | — | 89 (1 se omite) |
| Lint del frontend | No arrancaba | Sin errores, con reglas de accesibilidad |

Las cifras de velocidad están en [rendimiento.es.md](rendimiento.es.md). La nota de Lighthouse en rendimiento va de 88 a 92.

**Encontrado y corregido en la verificación final**

- Aceptar, rechazar y cancelar solicitudes de amistad fallaba siempre desde la lista de amigos: se enviaba el número de la solicitud en lugar del número del jugador.
- El perfil de otro jugador ofrecía «Añadir amigo» aunque ya hubiera una solicitud. Ahora dice «Solicitud enviada» o deja aceptarla.
- Los avisos de «no encontrado» de la API salían en inglés y nombraban clases internas.
- Un nombre de invitado en blanco no daba ningún aviso.

**Queda pendiente en el código**

- 148 usos de `any` en el frontend: el lint avisa de ellos, pero no da error.
- El frontend no tiene pruebas automáticas propias.
- El correo no se verifica al registrarse ([known-issues.md](known-issues.md)).

---

## 9. Lista para el día que se publique

- [ ] Rellenar el proveedor de alojamiento (`HOSTING`) en los textos legales y poner un correo de contacto
- [ ] Tener por escrito el permiso de Danitron y de Payasy para usar sus ilustraciones
- [ ] Definir `QUEUE_CONNECTION` y `BROADCAST_CONNECTION` en el despliegue con Coolify
- [ ] Probar la entrada con Google y Discord con sus claves reales
- [ ] Repetir los formularios principales y una partida completa en el dominio definitivo
- [ ] Pasar securityheaders.com y, si no hay avisos, cambiar la CSP de solo informar a obligatoria
- [ ] Pasar PageSpeed Insights y comparar con la tabla de la sección 8
- [ ] Dar de alta el sitio en Search Console y enviar el sitemap
- [ ] Comprobar la vista previa al compartir un enlace
- [ ] Guardar las copias de seguridad fuera del servidor y probar una restauración
- [ ] Activar un monitor de disponibilidad

> Esta guía y este plan son técnicos y no sustituyen asesoramiento jurídico: los textos legales conviene revisarlos con un profesional si el proyecto pasa a tener actividad económica.
