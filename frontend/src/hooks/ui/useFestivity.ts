// src/hooks/ui/useFestivity.ts
// Fiesta de hoy con sus adornos. Los dibujos solo se descargan los días de fiesta.

import { useEffect, useState } from "react";
import { currentFestivity, type Festivity } from "../../utils/festivities";
import { logWithTime } from "../../utils/logger";

type Decorations = typeof import("../../components/festive/Decorations");

export function useFestivity(): { festivity: Festivity; decorations: Decorations } | null {
	const [festivity] = useState(currentFestivity);
	const [decorations, setDecorations] = useState<Decorations | null>(null);

	useEffect(() => {
		if (!festivity) return;
		let active = true;
		import("../../components/festive/Decorations")
			.then((module) => active && setDecorations(module))
			// Sin adornos la web funciona igual
			.catch((error) => logWithTime("No se han podido cargar los adornos", error, "error"));
		return () => {
			active = false;
		};
	}, [festivity]);

	return festivity && decorations ? { festivity, decorations } : null;
}
