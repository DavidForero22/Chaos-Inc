// Accesibilidad comprobada: SI

import { useLoadingStore } from "../../store/ui/useLoadingStore";
import { LogoLoader } from "./Logo.tsx";

export function GlobalLoader() {
	const { requestCount, message } = useLoadingStore();

	if (requestCount === 0) return null;

	return (
		<div
			className="fixed inset-0 z-9999 bg-gray-900/60 backdrop-blur-sm flex flex-col items-center justify-center"
			role="alert"
			aria-live="assertive"
			aria-busy="true"
			aria-label="Cargando contenido, por favor espera"
		>
			<LogoLoader />

			<h2 className="mt-4 text-xl font-bold text-white text-center tracking-widest uppercase [font-family:var(--ar-titulo)]">
				{message}
			</h2>
		</div>
	);
}
