// src/store/ui/useSettingsStore.ts
// Preferencias de este navegador (la tuerca de configuración)

import { create } from "zustand";

const KEY = "ajustes";
const DEFAULTS = { volume: 60, onlyAlerts: false };

type Settings = typeof DEFAULTS;

function load(): Settings {
	try {
		const { volume, onlyAlerts } = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
		return {
			volume: typeof volume === "number" && volume >= 0 && volume <= 100 ? volume : DEFAULTS.volume,
			onlyAlerts: onlyAlerts === true,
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
			const { volume, onlyAlerts } = get();
			localStorage.setItem(KEY, JSON.stringify({ volume, onlyAlerts }));
		} catch {
			// Sin almacenamiento, dura hasta recargar
		}
	},
}));
