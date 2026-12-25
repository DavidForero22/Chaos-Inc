// src/store/ui/useSettingsStore.ts
// Preferencias de este navegador (la tuerca de configuración)

import { create } from "zustand";
import { DEFAULT_LANGUAGE, isLanguage, type Language } from "../../i18n/index.ts";

const KEY = "ajustes";
/** «auto» sigue al dispositivo */
const THEMES = ["auto", "claro", "oscuro"] as const;
export type Theme = (typeof THEMES)[number];

interface Settings {
	volume: number;
	onlyAlerts: boolean;
	language: Language;
	/** Lo lee también el script de index.html, antes de cargar la web */
	tema: Theme;
}

const DEFAULTS: Settings = { volume: 60, onlyAlerts: false, language: DEFAULT_LANGUAGE, tema: "auto" };

function load(): Settings {
	try {
		const { volume, onlyAlerts, language, tema } = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
		return {
			volume: typeof volume === "number" && volume >= 0 && volume <= 100 ? volume : DEFAULTS.volume,
			onlyAlerts: onlyAlerts === true,
			language: isLanguage(language) ? language : DEFAULTS.language,
			tema: THEMES.includes(tema) ? tema : DEFAULTS.tema,
		};
	} catch {
		return DEFAULTS;
	}
}

/** El tema guardado ahora mismo, que puede haberlo cambiado otra pestaña */
export const storedTheme = () => load().tema;

interface SettingsState extends Settings {
	/** `volume` va de 0 (silencio) a 100; con `onlyAlerts` solo suena lo que pide hacer algo */
	setSettings: (changes: Partial<Settings>) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
	...load(),
	setSettings: (changes) => {
		set(changes);
		try {
			const { volume, onlyAlerts, language, tema } = get();
			localStorage.setItem(KEY, JSON.stringify({ volume, onlyAlerts, language, tema }));
		} catch {
			// Sin almacenamiento, dura hasta recargar
		}
	},
}));
