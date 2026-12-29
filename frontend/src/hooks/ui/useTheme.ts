// src/hooks/ui/useTheme.ts
// Mantiene el tema al día: al elegirlo, al cambiar el del dispositivo y al cambiarlo en otra pestaña.
// El primero lo pone el script de index.html, antes de pintar; aquí se usa esa misma función.

import { useEffect } from "react";
import { storedTheme, useSettingsStore, type Theme } from "../../store/ui/useSettingsStore.ts";
import { fade } from "../../utils/fade.ts";

declare global {
	interface Window {
		/** Definida en index.html: resuelve «auto» y cambia el atributo y el color del navegador */
		ponerTema: (tema: Theme) => void;
	}
}

const FADE_MS = 350;

/** Pone el tema elegido, con un fundido si cambia algo a la vista */
function showTheme() {
	const theme = useSettingsStore.getState().tema;
	const isDark = theme === "oscuro" || (theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
	if (document.documentElement.dataset.tema === (isDark ? "oscuro" : "claro")) return;
	// Con varios cambios seguidos, cada fundido lleva al último elegido
	void fade(() => window.ponerTema(useSettingsStore.getState().tema), FADE_MS);
}

export function useTheme() {
	const theme = useSettingsStore((s) => s.tema);

	useEffect(() => {
		showTheme();
		if (theme !== "auto") return;
		const device = matchMedia("(prefers-color-scheme: dark)");
		device.addEventListener("change", showTheme);
		return () => device.removeEventListener("change", showTheme);
	}, [theme]);

	useEffect(() => {
		// `key` es null cuando la otra pestaña lo borra todo
		const sync = (e: StorageEvent) => {
			if (e.key === "ajustes" || e.key === null) useSettingsStore.setState({ tema: storedTheme() });
		};
		window.addEventListener("storage", sync);
		return () => window.removeEventListener("storage", sync);
	}, []);
}
