// src/store/ui/useSettingsStore.ts
// Preferencias de este navegador (la tuerca de configuración)

import { create } from "zustand";

const KEY = "ajustes";
const DEFAULTS = { volume: 60 };

function load(): typeof DEFAULTS {
	try {
		const volume = JSON.parse(localStorage.getItem(KEY) ?? "{}")?.volume;
		return { volume: typeof volume === "number" && volume >= 0 && volume <= 100 ? volume : DEFAULTS.volume };
	} catch {
		return DEFAULTS;
	}
}

interface SettingsState {
	/** De 0 (silencio) a 100 */
	volume: number;
	setVolume: (volume: number) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
	...load(),
	setVolume: (volume) => {
		set({ volume });
		try {
			localStorage.setItem(KEY, JSON.stringify({ volume }));
		} catch {
			// Sin almacenamiento, dura hasta recargar
		}
	},
}));
