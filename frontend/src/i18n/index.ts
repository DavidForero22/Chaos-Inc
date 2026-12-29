// src/i18n/index.ts
// Idiomas de la web. Los textos están en src/locales/{idioma}/*.json y se piden con t("archivo:grupo.clave").
//
// `t` lee el idioma en el momento de llamarla: úsala al pintar, nunca al cargar un módulo. En las listas de
// src/data los textos son «getters» por eso mismo. Al cambiar de idioma, App se vuelve a pintar entera.

import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import { fade } from "../utils/fade.ts";

/** Idiomas disponibles, con su nombre y el formato de sus fechas y números */
export const LANGUAGES = {
	es: { name: "Español", locale: "es-ES" },
	en: { name: "English", locale: "en-GB" },
} as const;

export type Language = keyof typeof LANGUAGES;

export const DEFAULT_LANGUAGE: Language = "es";

export const isLanguage = (value: unknown): value is Language => typeof value === "string" && Object.hasOwn(LANGUAGES, value);

// Tres descargas por idioma: con `base` arranca la web y los otros dos los piden las páginas que los usan
const TEXTS = {
	es: {
		base: () => import("../locales/es/base.ts"),
		play: () => import("../locales/es/play.ts"),
		pages: () => import("../locales/es/pages.ts"),
	},
	en: {
		base: () => import("../locales/en/base.ts"),
		play: () => import("../locales/en/play.ts"),
		pages: () => import("../locales/en/pages.ts"),
	},
} satisfies Record<Language, unknown>;

type Group = keyof (typeof TEXTS)[Language];

const wanted = new Set<Group>();

async function load(language: Language, group: Group) {
	const texts = (await TEXTS[language][group]()).default;
	for (const [file, content] of Object.entries(texts)) i18next.addResourceBundle(language, file, content);
}

/** Descarga un grupo de textos en el idioma actual */
export async function loadTexts(group: Group) {
	wanted.add(group);
	const language = currentLanguage();
	await load(language, group);
	// Mientras se descargaba, puede haber cambiado el idioma
	if (language !== currentLanguage()) await load(currentLanguage(), group);
}

/** Descarga una página o una ventana junto con los textos que usa */
export const withTexts = <Module>(group: Group, load: () => Promise<Module>) => async () =>
	(await Promise.all([load(), loadTexts(group)]))[0];

export const currentLanguage = (): Language => (isLanguage(i18next.language) ? i18next.language : DEFAULT_LANGUAGE);

/** Un texto que falta se ve como su clave: en desarrollo avisa y al compilar las páginas detiene la compilación */
function missingText(key: string) {
	if (typeof window === "undefined") throw new Error(`Falta el texto «${key}»`);
	console.error(`Falta el texto «${key}», o no se ha descargado su grupo`);
	return key;
}

export async function startLanguage(language: Language) {
	if (!i18next.isInitialized) await i18next.use(initReactI18next).init({
		lng: language,
		fallbackLng: DEFAULT_LANGUAGE,
		defaultNS: "common",
		ns: [],
		resources: {},
		interpolation: { escapeValue: false }, // React ya escapa los textos
		react: { useSuspense: false },
		parseMissingKeyHandler: missingText,
	});
	await loadTexts("base");
	showLanguage(language);
}

const FADE_MS = 260;

/** Cambia el idioma sin recargar: descarga los textos y vuelve a pintar la web, con un fundido */
export async function changeLanguage(language: Language) {
	await Promise.all([...wanted].map((group) => load(language, group)));
	await fade(async () => {
		await i18next.changeLanguage(language);
		showLanguage(language);
		// Que React pinte los textos nuevos antes de que empiece el fundido
		await new Promise((resolve) => setTimeout(resolve));
	}, FADE_MS);
}

function showLanguage(language: Language) {
	if (typeof document !== "undefined") document.documentElement.lang = language;
}

export const t = i18next.t;
