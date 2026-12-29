// Accesibilidad comprobada: SI

import { useLoadingStore } from "../../store/ui/useLoadingStore";
import { LogoLoader } from "./Logo.tsx";
import { t } from "../../i18n/index.ts";

/** Solo en la partida. La web usa esqueletos y el estado de cada botón */
export function GlobalLoader() {
	const { requestCount, message } = useLoadingStore();

	if (requestCount === 0) return null;

	return (
		<div
			className="fixed inset-0 z-9999 bg-gray-900/60 backdrop-blur-sm flex flex-col items-center justify-center"
			role="alert"
			aria-live="assertive"
			aria-busy="true"
			aria-label={t("common:globalLoader.cargandoContenidoPorFavorEspera")}
		>
			<LogoLoader />

			<h2 className="mt-4 text-xl font-bold text-white text-center tracking-widest uppercase [font-family:var(--ar-titulo)]">
				{message ?? t("common:globalLoader.cargando")}
			</h2>
		</div>
	);
}
