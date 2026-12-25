// Título y datos de cada página, según la lista de data/app/pages.ts
import { DEFAULT_DESCRIPTION, findPage, titleOf } from "../data/app/pages.ts";

export const pageName = (pathname: string) => findPage(pathname).name;

export const pageTitle = (pathname: string) => titleOf(findPage(pathname));

/** Al cambiar de página sin recargar, el <head> tiene que contar lo mismo que si se entrara directamente */
export function updateHead(pathname: string) {
	const page = findPage(pathname);
	document.title = titleOf(page);
	document.querySelector('meta[name="description"]')?.setAttribute("content", page.description ?? DEFAULT_DESCRIPTION);

	document.querySelector('meta[name="robots"]')?.remove();
	document.querySelector('link[rel="canonical"]')?.remove();
	if (page.index) {
		const canonical = document.createElement("link");
		canonical.rel = "canonical";
		canonical.href = window.location.origin + page.path;
		document.head.append(canonical);
	} else {
		const robots = document.createElement("meta");
		robots.name = "robots";
		robots.content = "noindex";
		document.head.append(robots);
	}
}
