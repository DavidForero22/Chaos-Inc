// src/prerender.tsx
// Solo se usa al compilar (scripts/prerender.ts): devuelve el HTML de una página de texto.

import { renderToString } from "react-dom/server";
import { Route, Routes, StaticRouter } from "react-router-dom";
import NotebookLayout from "./layouts/NotebookLayout.tsx";
import { DEFAULT_LANGUAGE, startLanguage } from "./i18n/index.ts";
import { TEXT_PAGES } from "./pages/textPages.ts";

export async function renderPage(path: string) {
	const page = TEXT_PAGES[path];
	if (!page) throw new Error(`«${path}» tiene prerender en pages.ts, pero falta en textPages.ts`);
	await startLanguage(DEFAULT_LANGUAGE);
	await page.preload();

	return renderToString(
		<StaticRouter location={path}>
			<Routes>
				<Route element={<NotebookLayout />}>
					<Route path={path} element={<page.Page />} />
				</Route>
			</Routes>
		</StaticRouter>,
	);
}
