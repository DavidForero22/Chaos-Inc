// src/hooks/ui/useMediaQuery.ts
// Si la pantalla cumple una condición de CSS, y avisa cuando cambia.

import { useEffect, useState } from "react";

export function useMediaQuery(condition: string) {
	const [matches, setMatches] = useState(() => matchMedia(condition).matches);

	useEffect(() => {
		const query = matchMedia(condition);
		const update = () => setMatches(query.matches);
		update();
		query.addEventListener("change", update);
		return () => query.removeEventListener("change", update);
	}, [condition]);

	return matches;
}
