# Buscadores y enlaces compartidos

Todo sale de una lista: [`frontend/src/data/app/pages.ts`](../frontend/src/data/app/pages.ts). Ahí está, para cada
dirección, su título, su descripción y si puede salir en buscadores (`index`).

Al compilar (`bun run build`), `frontend/scripts/prerender.ts` escribe con ella:

- El HTML de cada página, con sus propios datos. Las de texto (`prerender: true`) llevan además su contenido, para los
  buscadores y las vistas previas que no ejecutan JavaScript.
- `sitemap.xml` (solo las páginas con `index`) y `robots.txt`.
- La lista de rutas de Nginx. Cualquier otra dirección responde 404 con la página de error de la web.

## Añadir una página

1. La ruta, en `App.tsx`. Si su texto no cambia, en `src/pages/textPages.ts`.
2. Sus datos, en `pages.ts`. Si falta, la compilación se detiene y dice cuál es.

El texto de una página con `prerender` no puede depender del navegador al pintarse por primera vez (`window`,
`document`, `matchMedia`): eso va dentro de un `useEffect`.

## Dominio

`VITE_SITE_URL` (sale de `DOMAIN` o `FRONTEND_URL` en los archivos de Docker). Se escribe al compilar.

## Al publicar en un servidor

- [ ] Dar de alta el dominio en [Google Search Console](https://search.google.com/search-console) y enviar `/sitemap.xml`.
- [ ] Probar la vista previa pegando un enlace en Discord y WhatsApp: portada, «Cómo jugar» y una sala.
- [ ] Comprobar que `https://dominio/no-existe` responde 404.
- [ ] Probar la portada en la [prueba de resultados enriquecidos](https://search.google.com/test/rich-results).
