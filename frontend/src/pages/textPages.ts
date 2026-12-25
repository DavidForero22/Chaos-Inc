// src/pages/textPages.ts
// Páginas cuyo texto ya viene escrito en el HTML (prerender en data/app/pages.ts).
// Su código se carga antes de arrancar la web: si no, el texto se cambiaría un momento por el esqueleto.

import { lazy, type ComponentType } from "react";
import { withTexts } from "../i18n/index.ts";

type PageModule = { default: ComponentType };

function textPage(load: () => Promise<PageModule>) {
	let loaded: PageModule | undefined;
	const preload = async () => {
		loaded = await load();
	};
	const Page = lazy(() =>
		// Ya descargada: se responde al momento, y así React no llega a mostrar el esqueleto
		loaded
			? ({ then: (done: (page: PageModule) => void) => done(loaded!) } as unknown as Promise<PageModule>)
			: load(),
	);
	return { Page, preload };
}

export const TEXT_PAGES: Record<string, ReturnType<typeof textPage>> = {
	"/": textPage(() => import("./MainMenuPage.tsx")),
	"/how-to-play": textPage(withTexts("pages", () => import("./info/HowToPlayPage.tsx"))),
	"/know-more": textPage(withTexts("pages", () => import("./info/KnowMorePage.tsx"))),
	"/legal": textPage(withTexts("pages", () => import("./legal/LegalNoticePage.tsx"))),
	"/privacy": textPage(withTexts("pages", () => import("./legal/PrivacyPage.tsx"))),
	"/rules": textPage(withTexts("pages", () => import("./legal/RulesPage.tsx"))),
	"/accessibility": textPage(withTexts("pages", () => import("./legal/AccessibilityPage.tsx"))),
};
