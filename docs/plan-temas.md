# Plan de temas claro y oscuro — Chaos Resources

Plan para que la web tenga un tema claro («oficina de día») y uno oscuro («oficina de noche»), y para conectar el selector que ya aparece apagado en Configuración.

> Redactado el 2026-12-25 a partir del código de la rama `dev` (`4e2baeb`). Las decisiones están aprobadas. **Estado:** las cinco fases están hechas y el selector, a la vista. Queda probarlo en un móvil real.
> Diseño de referencia: [lienzo con las pantallas en los dos temas](https://claude.ai/artifact/Ya4LSFYKMipgX71x5hUpea) (privado). Sus valores están en el [anexo](#anexo-estilos-del-prototipo), así que el plan no depende de él.

---

## 1. Decisiones aprobadas

| Tema | Decisión |
| --- | --- |
| **Claro** | El diseño de hoy, algo más luminoso: mesa clara, papel más blanco, sombras suaves. |
| **Oscuro** | La misma mesa de noche, con el flexo encendido: papel oscuro cálido, tinta crema. Se mantienen sellos, cinta y carpeta. Nunca negro puro. |
| **Tema inicial** | El del dispositivo. El selector tiene tres opciones: **Automático** (por defecto), **Claro** y **Oscuro**. |
| **Dónde se guarda** | En el navegador, junto al volumen. No va en la cuenta ni toca el servidor. |
| **Administración** | También tendrá tema oscuro, pero al final. Hasta entonces se queda siempre en claro. |
| **Animación de inicio** | Se conserva su dibujo y solo se atenúa en oscuro, para que no deslumbre al entrar. |

**Fuera del plan:** redibujar cartas, logros e ilustraciones; la imagen para compartir; y las herramientas de depuración, que solo deben seguir siendo legibles.

---

## 2. Situación actual

| Dato | Cantidad |
| --- | --- |
| Usos de las variables `--ar-*` | 953 |
| Colores hexadecimales en módulos CSS | 458, en 58 de 74 hojas |
| Fondos blancos fijos | 43 |
| Clases de color de Tailwind en componentes | 91, casi todas en «Cómo jugar» |

El recuento es posterior al del lienzo: difiere porque se ha borrado el panel de administración antiguo y se han unificado colores.

La base es buena, pero cambiar solo las variables **no basta**. Hay cuatro problemas:

1. **Tintas usadas como fondo.** 51 declaraciones pintan un fondo con una variable de tinta (`--ar-tinta`, `--ar-teal`, `--ar-sello` o las de los roles), a menudo con texto blanco encima. En oscuro esas variables se aclaran y el texto dejaría de leerse. Es el riesgo principal.
2. **Colores escritos a mano.** Tarjetas, ventanas y botones secundarios seguirían blancos.
3. **Gráficas.** Los colores están dentro del código de cada una, y la ficha emergente se dibuja fuera de la página.
4. **`multiply`.** Los sellos se oscurecen con el papel y desaparecerían. Está en [`archivo.css`](../frontend/src/styles/archivo.css), [`MainMenuPage`](../frontend/src/pages/MainMenuPage.module.css), [`ErrorLayout`](../frontend/src/layouts/ErrorLayout.module.css) y, como mezcla de fondo, en [`Navbar`](../frontend/src/components/ui/Navbar/Navbar.module.css).

---

## 3. Cómo funcionará

**Un atributo en la página.** `<html data-tema="claro|oscuro">` guarda el tema ya resuelto; «Automático» no llega nunca al CSS.

**Los temas solo cambian variables.** Viven en un archivo nuevo, `frontend/src/styles/temas.css`. Los componentes usan variables con nombre de función y no saben qué tema hay. Una regla `:root[data-tema="oscuro"] .clase` dentro de un módulo es la excepción, para lo que no se resuelve con un color: luces, filtros o texturas.

**Sin destello al cargar.** El tema se decide en el script que ya existe en la cabecera de [`index.html`](../frontend/index.html), antes de pintar. Es necesario porque varias páginas llevan su contenido escrito en el HTML ([`prerender.ts`](../frontend/scripts/prerender.ts)). Por lo mismo, ningún componente de esas páginas debe pintar algo distinto según el tema: lo hace el CSS.

```js
// Dentro del try que ya existe, en index.html
var tema = (JSON.parse(localStorage.getItem("ajustes") || "{}") || {}).tema;
document.documentElement.dataset.tema = tema === "claro" || tema === "oscuro" ? tema
  : matchMedia("(prefers-color-scheme: dark)").matches ? "oscuro" : "claro";
```

Este bloque necesita su propio `try`: si `ajustes` está dañado, no debe impedir lo que viene después. Sin JavaScript ni atributo, se ve el claro.

### Variables nuevas

| Variable | Para qué | Claro | Oscuro |
| --- | --- | --- | --- |
| `--ar-superficie` | Tarjetas, ventanas, botones secundarios (hoy `#fff`) | `#ffffff` | `#3a342e` |
| `--ar-campo` | Fondo de los campos de texto | `#ffffff` | `#1d1a17` |
| `--ar-btn-1`, `--ar-btn-2`, `--ar-btn-canto` | Botón principal | `#1f5a5e`, `#143e41`, `#0c2a2c` | `#2a777b`, `#1f5d61`, `#0b2628` |
| `--ar-relleno`, `--ar-sobre-relleno` | Bloque de tinta y su texto | `#1f2326`, `#ffffff` | `#efe7d8`, `#231f1c` |
| `--ar-relleno-teal`, `-sello`, `-jefe`, `-secre`, `-sind`, `-beca` | Etiquetas de color con texto blanco | Los de hoy | Los de hoy: no se aclaran |
| `--ar-linea` | Separadores | El de hoy | `rgba(239,231,216,.24)` |
| `--ar-foto` | Fondo de los retratos | El de hoy | `#5d7780` |
| `--ar-negro` | Contorno de los dibujos (hoy `--negro`, definido en seis archivos) | `#16140f` | `#0e0c0a` |

La clave es separar los dos oficios del verde azulado y de las tintas: `--ar-teal` queda para texto y enlaces, y `--ar-btn-*` o `--ar-relleno-*` para fondos.

Al hacer la fase 1 salieron otras que el tema oscuro también tiene que definir (están todas en `temas.css`):

| Variable | Para qué | En oscuro |
| --- | --- | --- |
| `--ar-relleno-rojo`, `--ar-relleno-gris` | Rojo de avisos y peligro; gris de etiquetas. Con texto blanco | No se aclaran |
| `--ar-hueso`, `--ar-rotulo` | Placas de la mesa y el texto que se escribe en ellas | Se invierten juntas |
| `--ar-tinta-fija`, `--ar-papel-fijo` | Texto sobre un color que no cambia, como el amarillo | No cambian nunca |
| `--ar-tinta-3` | Texto de ejemplo y controles apagados | `#ada28e` |
| `--ar-linea-2`, `--ar-papel-3`, `--ar-canto`, `--ar-canto-2` | Otro separador, la hoja de detrás y los cantos de las ventanas | Decididos en `temas.css`; revisar en pantalla |
| `--ar-campo-apagado`, `--ar-exito` | Campo bloqueado y mensaje de éxito | Decididos en `temas.css`; revisar en pantalla |

`--ar-foto` sustituye a `--ar-cristal`. Los colores que solo usa un componente son variables al principio de su hoja (`--cartulina`, `--pared`, `--acento`…), para cambiarlos ahí. Las barras y puntos sin texto siguen usando la tinta, porque en oscuro conviene que se aclaren.

### Paleta existente en cada tema

| Variable | Hoy | Claro | Oscuro |
| --- | --- | --- | --- |
| `--ar-papel` | `#f3f1ea` | `#fdfcf8` | `#2c2824` |
| `--ar-papel-2` | `#e9e5da` | `#f5f2e9` | `#25211e` |
| `--ar-carton` | `#c79a62` | `#dfba86` | `#5a4229` |
| `--ar-tinta` | `#1f2326` | igual | `#efe7d8` |
| `--ar-tinta-2` | `#4f565b` | `#50575c` | `#b9ae9b` |
| `--ar-teal` | `#1f5a5e` | igual | `#7cc6c3` |
| `--ar-teal-osc` | `#143e41` | igual | `#a5dbd8` |
| `--ar-sello` | `#b0221b` | igual | `#ff8071` |
| `--ar-boli-rojo` | `#c4261d` | igual | `#ff8b7d` |
| `--ar-boli-azul` | `#1d3f8f` | igual | `#a3bdf7` |
| `--ar-jefe` | `#7a5200` | igual | `#ecbd57` |
| `--ar-secre` | `#1f4e8c` | igual | `#96bcf4` |
| `--ar-sind` | `#a8201a` | igual | `#ff9487` |
| `--ar-beca` | `#2f6420` | igual | `#98d181` |
| `--ar-copia` | `#f8e9a6` | igual | `#4b4020` |
| `--ar-marca` | `#fff35c` | igual | `rgba(226,190,48,.42)` |
| `--ar-ficha` * | `#fbfaf5` | igual | `#322d28` |
| `--ar-hilo` * | `#b9a97f` | igual | `#8d8069` |
| `--ar-aviso` * | `#fbeceb` | igual | `#4a2522` |

\* El valor oscuro es una propuesta: no se definió como variable en el prototipo y hay que verlo en pantalla.

---

## 4. Fases

Cada fase se entrega por separado. El selector no se activa hasta terminar la 5; mientras tanto, el oscuro se prueba escribiendo `document.documentElement.dataset.tema = "oscuro"` en la consola, o `localStorage.ajustes = '{"tema":"oscuro"}'` y recargando para que se quede.

### Antes de empezar

- [x] **Unir `traduccion-fase-1` a `dev`.** Esa rama cambia 172 archivos de `frontend/src`, entre ellos el selector, los ajustes, las gráficas y «Cómo jugar», justo lo que toca este plan.
- [x] Guardar capturas de todas las pantallas, en escritorio y móvil, para comparar.

### Fase 1 · Ordenar los colores, sin cambio visible

Es la fase más larga y la que más riesgo quita.

- [x] Crear en `archivo.css` las variables nuevas con los valores de hoy.
- [x] Repasar los 51 fondos pintados con tintas y pasarlos a `--ar-relleno-*` o `--ar-btn-*`.
- [x] Cambiar los 43 fondos blancos por `--ar-superficie` o `--ar-campo`.
- [x] Sustituir los hexadecimales que sean papel, tinta, línea o sombra. Los que forman parte de un dibujo se quedan.
- [x] Unificar `--negro` y `--hueso`, y borrar las variables `--nb-*` que nadie use en [`NotebookLayout`](../frontend/src/layouts/NotebookLayout.module.css).

Orden por colores escritos a mano: partida (159), perfil (117), piezas comunes (42), sala de espera (27), estructura (21), páginas (21), editor de personaje (15), versiones (13) y salas (8). La administración (34) va en la fase 5.

**Hecho cuando:** las capturas son iguales a las de antes y ningún texto blanco descansa sobre una variable que se aclare en oscuro.

### Fase 2 · Montar los temas

- [x] Crear `temas.css` con las dos paletas, `color-scheme` en cada una, e importarlo en [`index.css`](../frontend/src/index.css) después de `archivo.css`.
- [x] Añadir `tema` a [`useSettingsStore`](../frontend/src/store/ui/useSettingsStore.ts): valor por defecto, validación al leer y **también al guardar**, porque `setSettings` escribe una lista cerrada de campos.
- [x] Crear `hooks/ui/useTheme.ts`: aplica el atributo, escucha los cambios del dispositivo si está en «Automático» y los de otras pestañas (evento `storage`).
- [x] Añadir el script de `index.html` y una etiqueta `theme-color` que siga al tema.
- [x] Sacar «Tema» de `COMING_SOON` en [`SettingsButton`](../frontend/src/components/ui/SettingsButton.tsx) y dejar su sustituto listo, sin mostrarlo.

**Hecho cuando:** el atributo cambia todas las variables, se recuerda al recargar y no hay destello.

Los colores salieron de `archivo.css`: ahora están solo en `temas.css`. El script de `index.html` define `ponerTema`, la única función que decide y aplica el tema, y `temasListos`, el interruptor que enseña el selector y hace que «Automático» siga al dispositivo. Se quitó en la fase 5.

### Fase 3 · La carpeta: páginas públicas y perfil

- [x] Mesa, cartón, papel y pestañas. En el móvil la madera es otra imagen (`background_1-movil.webp`): la luz va en las dos reglas.
- [x] Piezas comunes: botones, sello, cinta, fluorescente, ventanas, avisos y pantallas de carga.
- [x] Inicio, Salas, Clasificación, Saber más, páginas legales, errores y sala secreta.
- [x] Perfil: cabecera, logros, amigos, historial, cuenta, galería, editor de personaje y vista de invitado.
- [x] «Cómo jugar»: cambiar las clases de Tailwind por colores del archivo, declarados en `@theme inline` para poder escribir `bg-jefe-fondo`. Los esquemas en blanco y negro llevan una placa crema en oscuro.
- [x] Adornos de temporada: revisarlos sobre fondo oscuro. No están en el prototipo.

**Hecho cuando:** todas las páginas de la carpeta se leen bien en los dos temas, en escritorio y móvil.

Medido con capturas a 1440 y 390 px, comparando cada texto con los píxeles que tiene detrás. Quedan fuera, a propósito, los logros y piezas bloqueados y la referencia pequeña del sello de las páginas de error. Los ajustes propios de cada componente van en un bloque `:root[data-tema="oscuro"]`, justo detrás de la regla que cambian.

### Fase 4 · Gráficas y partida

- [x] Reunir en un archivo los colores, la fuente y la ficha emergente que hoy se repiten en las cinco [gráficas](../frontend/src/components/profile/stats/graphs). Pasarán a leer el tema activo y a redibujarse al cambiarlo. Sus textos para lectores de pantalla no cambian.
- [x] Sala de espera y sus dibujos ([`MeetingRoomScene`](../frontend/src/components/lobby/MeetingRoomScene.tsx), 51 colores): bajar la luz de la escena, no redibujarla.
- [x] Mesa: pared, ventana de noche, tablero con luz cálida y placas de los rivales.
- [x] Las cartas se quedan en crema algo atenuado. El aviso «Tu turno» y el botón principal conservan el amarillo.
- [x] Ventanas de la partida: registro, guía de iconos, reto de suerte, abandono, muerte y final.

**Hecho cuando:** se puede jugar una partida completa en oscuro y se distinguen turno, vida, alcance, rol y cartas desactivadas igual que en claro.

Las gráficas comparten colores, letra y ficha emergente en `chartTheme.ts` y se redibujan al cambiar de tema. La ventana «¿Te vas de la partida?» imita un Windows antiguo y no cambia.

### Fase 5 · Administración, inicio y activación

- [x] Sala de control y ventana de usuario. Hasta aquí, su contenedor fija las variables del claro.
- [x] Atenuar la animación de inicio y su color de fondo en `index.html`.
- [x] Quitar el interruptor `temasListos`: el selector se ve con Automático, Claro y Oscuro, sin «Próximamente».
- [x] Añadir el tema a la lista de datos guardados en el navegador de la [página de privacidad](../frontend/src/pages/legal/PrivacyPage.tsx).
- [x] Documentar en el README del frontend, en los dos idiomas, cómo se eligen los colores. Añadir los textos nuevos a los archivos de idioma.

**Hecho cuando:** cualquiera puede cambiar de tema y toda la web responde.

---

## 5. Comprobaciones

En cada fase, en claro y oscuro, a 1440 px y 390 px:

- [x] `bun run lint` y `bun run build` sin errores.
- [x] Contraste: 4,5:1 en texto normal; 3:1 en texto grande, iconos y bordes de controles. Medirlo sobre la superficie real, no solo sobre el papel: `--ar-tinta-2` baja de 6,7:1 en el papel a 4,8:1 en la cartulina del perfil.
- [x] Estados: ratón encima, foco con teclado, desactivado, seleccionado y error.
- [x] El claro no ha cambiado donde no debía.

Antes de activar el selector:

- [x] Recargar con la red frenada en las páginas con HTML ya escrito: ni destello ni salto.
- [x] Cambiar el tema del dispositivo con «Automático», cambiarlo en otra pestaña y durante una partida.
- [x] Probar con el almacenamiento bloqueado y con `ajustes` dañado.
- [x] Repetir las medidas de [rendimiento](rendimiento.es.md): los temas no deben añadir imágenes ni superar sus límites.
- [ ] Probar en un móvil real que la mesa oscura se mueve con fluidez.

Resultado: 504 capturas revisadas. Con la red y el procesador frenados, el mismo LCP en los dos temas (portada, 2,6 s) y CLS por debajo de 0,01. Los temas no añaden JavaScript ni imágenes. La portada descarga 213 KB de JavaScript, por encima del límite de 200; no era por los temas y ya está corregido (193 KB, en [rendimiento](rendimiento.es.md)).

Los estados se han repasado con el navegador en escritorio: ratón encima y foco con teclado de cada tipo de control, en los dos temas, y los errores de los formularios y de la partida en oscuro. De ahí salió el contorno del foco de la mesa y la sala de espera (`--foco`), que casi no se veía.

Falta probarlo en un móvil real.

`bun run check:colors`, que también se ejecuta al compilar, falla si aparece un color nuevo escrito a mano fuera de `src/styles`, los dibujos y las variables de cada componente.

---

## 6. Riesgos

| Riesgo | Cómo se evita |
| --- | --- |
| Texto blanco sobre una tinta que en oscuro es clara | Fase 1 completa antes de tocar el tema |
| Conflictos con la traducción | Unir antes su rama. No llevar las dos tareas a la vez sobre los mismos archivos |
| Copiar el prototipo tal cual | Sus reglas van por encima de los componentes. Sirven para saber qué valor usar, no como código final |
| Pantallas que el prototipo no cubre: sala de espera, galería, editor, historial, errores, administración, final de partida y adornos | Decidir su aspecto dentro de su fase, con capturas |
| Capturas antiguas en «Cómo jugar», muy claras sobre papel oscuro | Rehacerlas junto con la fase 5 del plan de traducción, que ya lo prevé, y solo una vez |

---

## Anexo: estilos del prototipo

Valores usados en el lienzo. `%Módulo.clase` indica el módulo CSS y la clase. **No es código para pegar**, y algunos nombres pueden haber cambiado desde que se hizo.

<details>
<summary>Ver los estilos</summary>

```css
/* ============ CLARO · oficina de día ============ */
[data-tema=claro]{
 color-scheme:light;
 --ar-papel:#fdfcf8;--ar-papel-2:#f5f2e9;--ar-carton:#dfba86;--ar-tinta-2:#50575c;
}
[data-tema=claro] %NotebookLayout.pageWrapper{background:
 radial-gradient(ellipse 70% 60% at 30% 0%,rgba(255,250,235,.75),transparent 70%),
 linear-gradient(rgba(255,243,220,.5),rgba(250,232,202,.42)),url("/background_1.webp");background-size:auto,auto,max(100%,1920px)}
[data-tema=claro] %NotebookLayout.notebookContainer{background:var(--ar-fibra),linear-gradient(170deg,#e8c897,var(--ar-carton) 40%,#d3ab73);
 box-shadow:0 2px 0 #b08a58,0 22px 36px -14px rgba(92,58,20,.5),0 6px 12px rgba(92,58,20,.2)}
[data-tema=claro] %NotebookLayout.notebookContainer::before{background:var(--ar-fibra),linear-gradient(#ebcb9b,#e2bd89)}
[data-tema=claro] %NotebookLayout.notebookPaper{background:linear-gradient(rgba(253,252,248,.62),rgba(248,246,239,.62)),var(--ar-grano),linear-gradient(var(--ar-papel),var(--ar-papel-2));
 box-shadow:0 1px 2px rgba(92,58,20,.25),0 6px 14px -6px rgba(92,58,20,.35)}
[data-tema=claro] %RoomList.corridor{background:linear-gradient(#e3dece 0 calc(100% - 74px),var(--negro) 0 calc(100% - 71px),#b07a4b 0)}
[data-tema=claro] %RegisteredProfileView.profile{--cartulina:#f7ebcd;--cartulina-2:#e6d3ac}
[data-tema=claro] %Office.office{background:var(--ar-grano),#c3d5db}
[data-tema=claro] %Office.floor{background:var(--ar-grano),#8b9da3}
[data-tema=claro] %Office.floor::before{background:#9fb5bd}
[data-tema=claro] %Office.table{background:var(--ar-fibra),#94614a;box-shadow:0 calc(24*var(--u)) 0 #4a2d20,0 calc(24*var(--u)) 0 var(--trazo) var(--negro)}
[data-tema=claro] %Office.table::after{border-color:#b37a60}

/* ============ OSCURO · oficina de noche ============ */
[data-tema=oscuro]{
 color-scheme:dark;
 --ar-tinta:#efe7d8;--ar-tinta-2:#b9ae9b;--ar-papel:#2c2824;--ar-papel-2:#25211e;--ar-carton:#5a4229;
 --ar-copia:#4b4020;--ar-teal:#7cc6c3;--ar-teal-osc:#a5dbd8;--ar-sello:#ff8071;--ar-boli-rojo:#ff8b7d;--ar-boli-azul:#a3bdf7;
 --ar-marca:rgba(226,190,48,.42);--ar-jefe:#ecbd57;--ar-secre:#96bcf4;--ar-sind:#ff9487;--ar-beca:#98d181;
 --blanco:#3a342e;--foto:#5d7780;--negro-n:#0e0c0a;
}
[data-tema=oscuro] %NotebookLayout.pageWrapper{background:
 radial-gradient(ellipse 52% 46% at 32% 0%,rgba(255,196,104,.34),transparent 72%),
 linear-gradient(rgba(14,14,22,.74),rgba(9,9,15,.86)),url("/background_1.webp");background-size:auto,auto,max(100%,1920px)}
[data-tema=oscuro] %NotebookLayout.notebookContainer{background:var(--ar-fibra),var(--ar-grano),linear-gradient(170deg,#6d5133,var(--ar-carton) 35%,#463320);
 box-shadow:0 2px 0 #2c1f12,0 24px 44px -8px #000,0 8px 14px rgba(0,0,0,.5)}
[data-tema=oscuro] %NotebookLayout.notebookContainer::before{background:var(--ar-fibra),var(--ar-grano),linear-gradient(#72563a,#654b30);box-shadow:inset 0 1px 0 rgba(255,220,160,.22),0 2px 3px -1px rgba(0,0,0,.5)}
[data-tema=oscuro] %NotebookLayout.notebookPaper{background:radial-gradient(ellipse 70% 480px at 28% 0,rgba(255,205,130,.09),transparent),var(--ar-grano),linear-gradient(var(--ar-papel),var(--ar-papel-2))}
[data-tema=oscuro] %NotebookLayout.notebookPaper::after{background-color:#1f1c19}
[data-tema=oscuro] %NotebookLayout.punch{background:radial-gradient(circle at 50% 40%,#2a1c0f,#4a3520 75%)}
[data-tema=oscuro] %NotebookLayout.scrollToTopBtn{background-color:#2a777b}
/* piezas compartidas */
[data-tema=oscuro] .ar-btn{background:linear-gradient(#2a777b,#1f5d61);box-shadow:0 4px 0 #0b2628,0 8px 12px -4px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.22)}
[data-tema=oscuro] .ar-btn--sm{box-shadow:0 3px 0 #0b2628,0 6px 10px -4px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.22)}
[data-tema=oscuro] .ar-btn--sec,[data-tema=oscuro] .ar-btn--peligro{background:var(--blanco);box-shadow:inset 0 0 0 2px currentColor}
[data-tema=oscuro] .ar-sello{mix-blend-mode:normal}
[data-tema=oscuro] .ar-cinta{background:rgba(190,174,130,.5)}
/* pestañas */
[data-tema=oscuro] %Navbar.bookmark{box-shadow:inset 0 2px 0 rgba(255,255,255,.16),inset 0 -6px 8px -6px rgba(0,0,0,.5),0 -2px 6px rgba(0,0,0,.35)}
[data-tema=oscuro] %Navbar.bookmark %Navbar.label{text-shadow:0 1px 0 rgba(0,0,0,.4)}
[data-tema=oscuro] %Navbar.tabHome,[data-tema=oscuro] %Navbar.mobileMenuTab{--tab:#4c606b}
[data-tema=oscuro] %Navbar.tabRooms{--tab:#28686a}
[data-tema=oscuro] %Navbar.tabLeaderboard{--tab:#70651b}
[data-tema=oscuro] %Navbar.tabHowTo{--tab:#4b6826}
[data-tema=oscuro] %Navbar.tabKnow{--tab:#5e574b}
[data-tema=oscuro] %Navbar.tabProfile{--tab:#6b5952}
[data-tema=oscuro] %Navbar.settingsTab,[data-tema=oscuro] %Navbar.tabLogin{--tab:#4a453e}
/* pie */
[data-tema=oscuro] %Footer.card{background:var(--ar-grano),#322d28}
[data-tema=oscuro] %Footer.col{border-color:rgba(239,231,216,.22)}
/* inicio */
[data-tema=oscuro] %MainMenuPage.photo{background:#3d3731}
[data-tema=oscuro] %MainMenuPage.print{filter:brightness(.88)}
[data-tema=oscuro] %MainMenuPage.badge{background:var(--blanco)}
[data-tema=oscuro] %MainMenuPage.badge::before{background:#1c1916}
[data-tema=oscuro] %MainMenuPage.badgeImg{background:#a89c84}
/* salas */
[data-tema=oscuro] %RoomsPage.search{background:#1d1a17}
[data-tema=oscuro] %RoomsPage.empty{background:rgba(0,0,0,.2)}
[data-tema=oscuro] %RoomList.corridor{--negro:#0e0c0a;--noche:#1b252d;--madera:#6f4426;background:linear-gradient(#45423e 0 calc(100% - 74px),var(--negro) 0 calc(100% - 71px),#4b301c 0)}
[data-tema=oscuro] %RoomList.room{background:#2f2a26}
[data-tema=oscuro] %RoomList.window::before{background:repeating-linear-gradient(#7a7468 0 9px,var(--negro) 9px 11px,transparent 11px 17px)}
[data-tema=oscuro] %RoomList.closed %RoomList.person{opacity:.6}
/* clasificación */
[data-tema=oscuro] %Leaderboard.polaroid{background:#3d3731}
[data-tema=oscuro] %Leaderboard.frame,[data-tema=oscuro] %Leaderboard.face{background:var(--foto)}
[data-tema=oscuro] %Leaderboard.row{border-color:#4d463e}
[data-tema=oscuro] %Leaderboard.rowMe{background:linear-gradient(100deg,transparent 0 .6%,rgba(226,190,48,.3) 1.2%,rgba(226,190,48,.22) 98.6%,transparent 99.4%)}
/* perfil */
[data-tema=oscuro] %RegisteredProfileView.profile{--cartulina:#423727;--cartulina-2:#342b1f}
[data-tema=oscuro] %ProfileHeader.polaroid{background:#4a433b}
[data-tema=oscuro] %ProfileHeader.photo{background:var(--foto)}
[data-tema=oscuro] %ProfileHeader.levelChip{color:#231f1c}
[data-tema=oscuro] %ProfileHeader.bar,[data-tema=oscuro] %ProfileAchievements.bar{background:#1d1a17}
[data-tema=oscuro] %ProfileAchievements.inner{background:var(--ar-grano),#2c2824}
[data-tema=oscuro] %ProfileAchievements.chip{background:var(--blanco)}
[data-tema=oscuro] %ProfileAchievements.chip[aria-pressed="true"]{background:var(--ar-tinta);color:#231f1c}
[data-tema=oscuro] %ProfileAchievements.sticker{background-color:var(--blanco);box-shadow:0 0 0 2px #0e0c0a,0 0 0 3px #6d6355}
[data-tema=oscuro] button%ProfileAchievements.sticker:not(%ProfileAchievements.locked){filter:brightness(.92)}
[data-tema=oscuro] %ProfileAchievements.upcoming{background:repeating-linear-gradient(45deg,#3a342c 0 6px,#332d26 6px 12px);box-shadow:0 0 0 2px #6d6355;color:#a3977f}
/* ventanas y ajustes */
[data-tema=oscuro] %SettingsButton.segments label:has(:checked){color:#231f1c}
/* cómo jugar */
[data-tema=oscuro] %HowToPlayPage.flags a{color:#1f2326;filter:brightness(.8)}
[data-tema=oscuro] %HowToPlayPage.flags a[aria-current]{box-shadow:inset -8px 0 0 #1f2326,3px 3px 4px rgba(0,0,0,.6);filter:none}
[data-tema=oscuro] :is(.text-gray-900,.text-gray-800){color:var(--ar-tinta)}
[data-tema=oscuro] .text-gray-700{color:#d8cfbf}
[data-tema=oscuro] .bg-yellow-50{background:#3d331c}[data-tema=oscuro] .text-yellow-800{color:var(--ar-jefe)}
[data-tema=oscuro] .bg-blue-50{background:#232f42}[data-tema=oscuro] .text-blue-800{color:var(--ar-secre)}
[data-tema=oscuro] .bg-red-50{background:#422623}[data-tema=oscuro] .text-red-800{color:var(--ar-sind)}
[data-tema=oscuro] .bg-green-50{background:#283622}[data-tema=oscuro] .text-green-800{color:var(--ar-beca)}
[data-tema=oscuro] .bg-purple-50{background:#352a42;border-color:#5d4a74}[data-tema=oscuro] :is(.text-purple-900,.text-purple-800){color:#cdb3ee}
[data-tema=oscuro] article .bg-white{background:#a89c84}
/* saber más */
[data-tema=oscuro] %KnowMorePage.city{background:linear-gradient(#0a1018,#17232e 65%,#4a3426)}
[data-tema=oscuro] %VersionTower.floor{background:#2b3942}
[data-tema=oscuro] %VersionTower.open %VersionTower.floor{background:var(--luz)}
[data-tema=oscuro] %VersionTower.content{background:#2f2a26;color:var(--ar-tinta)}
[data-tema=oscuro] %VersionTower.quote{border-color:#8d8069}
/* partida */
[data-tema=oscuro] %Office.office{background:radial-gradient(ellipse 60% 70% at 50% 55%,rgba(255,200,120,.12),transparent),var(--ar-grano),#27343d;color:#efe7d8;--hueso:#342e29;--rojo:#c8281f}
[data-tema=oscuro] %Office.floor{background:var(--ar-grano),#1a2125}
[data-tema=oscuro] %Office.floor::before{background:#36454e}
[data-tema=oscuro] %Office.table{background:radial-gradient(ellipse at 50% 45%,rgba(255,196,110,.3),rgba(10,5,2,.5) 78%),var(--ar-fibra),#5c3a2b;box-shadow:0 calc(24*var(--u)) 0 #1a0f0a,0 calc(24*var(--u)) 0 var(--trazo) var(--negro)}
[data-tema=oscuro] %Office.table::after{border-color:#7d503c}
[data-tema=oscuro] %Office.tools>*{color:#efe7d8}
[data-tema=oscuro] %OpponentCard.rival{--placa:#3d525d;--canto:#22303a}
[data-tema=oscuro] %OpponentCard.plate{background:linear-gradient(105deg,#fff0 20%,#ffffff1c 21% 30%,#fff0 31% 36%,#ffffff17 37% 40%,#fff0 41%),var(--placa)}
[data-tema=oscuro] %OpponentCard.boss,[data-tema=oscuro] %TurnSign.mine{color:#12100f}
[data-tema=oscuro] %PlayerStats.face{background:var(--foto)}
[data-tema=oscuro] %Card.card{--hueso:#e2d8c2}
/* --- segunda pasada --- */
[data-tema=oscuro] %RegisteredProfileView.profile{--cartulina:#4c3c29;--cartulina-2:#382c20}
[data-tema=oscuro] %HonorFrame.drawing{filter:brightness(.72)}
[data-tema=oscuro] %ProfileHeader.pin{background:radial-gradient(circle at 35% 30%,#ff8b7a,#c4261d 45%,#7c120c)}
[data-tema=oscuro] %GraphsProfile.statLabel,[data-tema=oscuro] %GraphsProfile.chartTitle{color:var(--ar-tinta-2)}
[data-tema=oscuro] %GraphsProfile.statValue,[data-tema=oscuro] %GraphsProfile.expandBtn{color:var(--ar-tinta);border-color:var(--ar-tinta-2)}
[data-tema=oscuro] %GraphsProfile.statValueHighlight{color:var(--ar-boli-azul)}
[data-tema=oscuro] %GraphsProfile.statRow,[data-tema=oscuro] %GraphsProfile.chartBlock{border-color:rgba(239,231,216,.24)}
[data-tema=oscuro] %GraphsProfile.chartBlock{background:rgba(0,0,0,.16)}
[data-tema=oscuro] %GraphsProfile.chartBlock [fill="#2b2b2b"]{fill:#efe7d8}
[data-tema=oscuro] %GraphsProfile.chartBlock :is([fill="#6b7280"],[fill="#555"],[fill="#555555"],[fill="#545964"]){fill:#b9ae9b}
[data-tema=oscuro] %GraphsProfile.chartBlock [fill="#1e3a8a"]{fill:#7fa3ee}
[data-tema=oscuro] %GraphsProfile.chartBlock [stroke="#1e3a8a"]{stroke:#7fa3ee}
[data-tema=oscuro] %GraphsProfile.chartBlock [fill="#374151"]{fill:#a9b4c2}
[data-tema=oscuro] %GraphsProfile.chartBlock [stroke="#374151"]{stroke:#a9b4c2}
[data-tema=oscuro] %GraphsProfile.chartBlock [fill="#b91c1c"]{fill:#e8695b}
[data-tema=oscuro] %GraphsProfile.chartBlock [stroke="#b91c1c"]{stroke:#e8695b}
[data-tema=oscuro] %GraphsProfile.chartBlock [fill="#92400e"]{fill:#dba14e}
[data-tema=oscuro] %GraphsProfile.chartBlock [stroke="#92400e"]{stroke:#dba14e}
[data-tema=oscuro] :is(%ModalLayout.btnSecondary,%ModalLayout.input,%ModalLayout.btnSocial){background:var(--blanco)}
[data-tema=oscuro] %ModalLayout.btnPrimary{background:linear-gradient(#2a777b,#1f5d61);box-shadow:0 3px 0 #0b2628}
[data-tema=oscuro] %ModalLayout.error{background:#4a2522}
[data-tema=oscuro] %PlayerActions.button:not(%PlayerActions.main){color:#efe7d8}
[data-tema=oscuro] %PlayerActions.button:disabled{background:#4a443d;color:#b9ae9b}
[data-tema=oscuro] %Office.window [fill="#d6e6ea"]{fill:#16222f}
[data-tema=oscuro] %Office.window [fill="#8ea9b4"]{fill:#2f4353}
[data-tema=oscuro] %Office.window [stroke="#efe7d2"]{stroke:#8c8371}
[data-tema=oscuro] %Office.chart{filter:brightness(.62)}
[data-tema=oscuro] .bg-gray-100{background:#3a3d42}
[data-tema=oscuro] ol.text-gray-700{--tw-prose:0}[data-tema=oscuro] ol.text-gray-700 li::marker{color:var(--ar-tinta)}
[data-tema=oscuro] %NotebookLayout.notebookPaper :is(img[src*="/guide/"]){filter:brightness(.9)}

[data-tema=oscuro] img[alt^="Dibujo conceptual"]{background:#e6dcc8;box-shadow:0 0 0 10px #e6dcc8}
```

</details>
