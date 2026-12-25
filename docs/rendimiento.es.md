# Rendimiento: límites y cómo medirlos

Medido con Lighthouse (móvil, 4G lenta simulada) sobre las imágenes de producción, el 24/12/2026.

| Página | Nota | LCP antes | LCP después | Peso antes | Peso después |
|---|---|---|---|---|---|
| Portada | 95 | 4,6 s | 2,9 s | 930 KB | 517 KB |
| Salas | 89 | 4,2 s | 3,7 s | 517 KB | 379 KB |
| Clasificación | 93 | 4,2 s | 3,2 s | 514 KB | 325 KB |
| Cómo jugar | 89 | 4,9 s | 3,5 s | 775 KB | 451 KB |

El LCP varía unas décimas entre mediciones. El objetivo de Google es 2,5 s.

El 25/12/2026 las páginas de texto pasaron a llevar su contenido escrito en el HTML ([seo.es.md](seo.es.md)). Lighthouse
estima los tiempos y no lo refleja; con la red y el procesador frenados de verdad (LCP, dos mediciones por página):

| Página | Antes | Después |
|---|---|---|
| Portada | 3,1-3,6 s | 2,6 s |
| Cómo jugar | 2,9-3,0 s | 2,2 s |
| Saber más | 3,2 s | 2,1 s |

El JavaScript de la portada subió a 213 KB al preparar la web para varios idiomas y ha bajado a **193 KB** (gzip, con los
adornos de Navidad; 185 KB sin ellos): los textos de la partida y el perfil ya no se adelantan en todas las páginas. Los
pide cada página que los usa, y Salas los adelanta.

## Límites

Si un cambio los supera, hay que justificarlo o corregirlo:

| Qué | Límite |
|---|---|
| Código (JS) que se descarga al entrar en la portada | 200 KB comprimidos |
| Peso total de una página pública en el móvil | 600 KB |
| LCP en las páginas públicas (Lighthouse, móvil) | 4 s, sin empeorar la tabla |
| CLS | 0,1 |
| Respuesta a un toque en el tablero | 200 ms |
| Cualquier petición de la API | 500 ms, y sin crecer en consultas con los datos |
| Una imagen de `frontend/public` | 150 KB (salvo las versiones a tamaño completo, que el móvil no descarga al entrar) |

## Cómo medir

```bash
npx lighthouse http://localhost:5173/ --only-categories=performance --view
```

Hay que hacerlo sobre la versión compilada (`docker/Dockerfile.prod`), no sobre el servidor de desarrollo.

## Reglas que ya aplica el proyecto

- **Consultas repetidas:** si se usa una relación sin cargarla antes con `with()`, las pruebas fallan y en desarrollo
  queda un aviso en el log (`AppServiceProvider`). `PerformanceTest` vigila el historial de partidas.
- **Imágenes:** en WebP, con `width` y `height`, y `loading="lazy"` si no se ven al entrar. Las que cambien deben
  cambiar también de nombre: el navegador las guarda seis meses.
- **Gráficas y conexión en directo:** se descargan solo al abrir las estadísticas o al entrar en Salas o una partida.
- **Páginas de entrada:** `frontend/scripts/prerender.ts` adelanta la descarga de su código (`file` en `pages.ts`).
- **Redis:** para buscar las claves de una sala, `App\Support\RoomKeys`; nunca `Redis::keys()`, que bloquea al resto.
