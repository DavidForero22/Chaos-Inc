// src/hooks/ui/useTheme.ts
// Mantiene el tema al día: al elegirlo, al cambiar el del dispositivo y al cambiarlo en otra pestaña.
// El primero lo pone el script de index.html, antes de pintar; aquí se usa esa misma función.

import { useEffect } from "react";
import { storedTheme, useSettingsStore, type Theme } from "../../store/ui/useSettingsStore.ts";

declare global {
	interface Window {
		/** Definida en index.html: resuelve «auto» y cambia el atributo y el color del navegador */
		ponerTema: (tema: Theme) => void;
		/** Definida en index.html: false mientras el oscuro esté a medias */
		temasListos: boolean;
	}
}

export function useTheme() {
	const theme = useSettingsStore((s) => s.tema);

	useEffect(() => {
		window.ponerTema(theme);
		if (theme !== "auto") return;
		const device = matchMedia("(prefers-color-scheme: dark)");
		const update = () => window.ponerTema("auto");
		device.addEventListener("change", update);
		return () => device.removeEventListener("change", update);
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
