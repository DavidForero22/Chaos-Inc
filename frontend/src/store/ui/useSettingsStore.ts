// src/store/ui/useSettingsStore.ts
// Preferencias de este navegador (la tuerca de configuración)

import { create } from "zustand";
import { DEFAULT_LANGUAGE, isLanguage, type Language } from "../../i18n/index.ts";

const KEY = "ajustes";
interface Settings {
	volume: number;
	onlyAlerts: boolean;
	language: Language;
}

const DEFAULTS: Settings = { volume: 60, onlyAlerts: false, language: DEFAULT_LANGUAGE };

function load(): Settings {
	try {
		const { volume, onlyAlerts, language } = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
		return {
			volume: typeof volume === "number" && volume >= 0 && volume <= 100 ? volume : DEFAULTS.volume,
			onlyAlerts: onlyAlerts === true,
			language: isLanguage(language) ? language : DEFAULTS.language,
		};
	} catch {
		return DEFAULTS;
	}
}

interface SettingsState extends Settings {
	/** `volume` va de 0 (silencio) a 100; con `onlyAlerts` solo suena lo que pide hacer algo */
	setSettings: (changes: Partial<Settings>) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
	...load(),
	setSettings: (changes) => {
		set(changes);
		try {
			const { volume, onlyAlerts, language } = get();
			localStorage.setItem(KEY, JSON.stringify({ volume, onlyAlerts, language }));
		} catch {
			// Sin almacenamiento, dura hasta recargar
		}
	},
}));
