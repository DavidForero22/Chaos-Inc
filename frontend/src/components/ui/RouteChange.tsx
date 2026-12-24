// src/components/ui/RouteChange.tsx
// Al cambiar de página: título de la pestaña, arriba del todo y el foco en el contenido,
// para que el teclado siga desde ahí y los lectores de pantalla digan dónde estás.

import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { focusContent } from "../../utils/focusContent.ts";
import { pageTitle } from "../../utils/pageTitle.ts";

export default function RouteChange() {
	const { pathname } = useLocation();
	const previous = useRef(pathname);

	useEffect(() => {
		document.title = pageTitle(pathname);
		window.scrollTo(0, 0);

		if (previous.current === pathname) return;
		previous.current = pathname;
		// Con una ventana abierta, el foco es suyo
		if (!document.activeElement?.closest("[role=dialog]")) focusContent();
	}, [pathname]);

	return null;
}
