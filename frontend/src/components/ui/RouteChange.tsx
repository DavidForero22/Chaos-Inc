// src/components/ui/RouteChange.tsx
// Al cambiar de página: título de la pestaña, arriba del todo y el foco en el contenido,
// para que el teclado siga desde ahí y los lectores de pantalla digan dónde estás.

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { focusContent } from "../../utils/focusContent.ts";
import { updateHead } from "../../utils/pageTitle.ts";

export default function RouteChange() {
	const { pathname } = useLocation();
	const { i18n } = useTranslation();
	const previous = useRef(pathname);

	useEffect(() => {
		updateHead(pathname);

		// Al entrar en la web no se toca: puede que ya se esté leyendo el texto que trae el HTML
		if (previous.current === pathname) return;
		previous.current = pathname;
		window.scrollTo(0, 0);
		// Con una ventana abierta, el foco es suyo
		if (!document.activeElement?.closest("[role=dialog]")) focusContent();
	}, [pathname, i18n.language]);

	return null;
}
