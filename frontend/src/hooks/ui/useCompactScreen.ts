// src/hooks/ui/useCompactScreen.ts
// Pantalla en la que la mesa usa el diseño de móvil: estrecha o muy baja.

import { useEffect, useState } from "react";

const QUERY = "(max-width: 1023px), (max-height: 700px)";

export function useCompactScreen() {
	const [compact, setCompact] = useState(() => matchMedia(QUERY).matches);

	useEffect(() => {
		const query = matchMedia(QUERY);
		const update = () => setCompact(query.matches);
		update();
		query.addEventListener("change", update);
		return () => query.removeEventListener("change", update);
	}, []);

	return compact;
}
