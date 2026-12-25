// src/components/game/ui/OrientationWarning.tsx
// En vertical, recomienda girar el móvil. Es un consejo: se puede seguir jugando sin girarlo.

import { useEffect, useRef, useState } from "react";
import { useDialogFocus } from "../../../hooks/ui/useDialogFocus.ts";
import { t } from "../../../i18n/index.ts";

/** Se recuerda mientras no se recargue la web, también entre partidas */
let dismissed = false;

export function OrientationWarning() {
	const [isPortrait, setIsPortrait] = useState(false);
	const [isDismissed, setIsDismissed] = useState(dismissed);

	useEffect(() => {
		const query = window.matchMedia("(orientation: portrait)");
		const update = () => setIsPortrait(query.matches);
		query.addEventListener("change", update);
		update();
		return () => query.removeEventListener("change", update);
	}, []);

	if (!isPortrait || isDismissed) return null;

	return (
		<RotateDialog
			onDismiss={() => {
				dismissed = true;
				setIsDismissed(true);
			}}
		/>
	);
}

function RotateDialog({ onDismiss }: { onDismiss: () => void }) {
	const boxRef = useRef<HTMLDivElement>(null);
	useDialogFocus(boxRef);

	return (
		<div
			ref={boxRef}
			tabIndex={-1}
			className="fixed inset-0 z-9999 bg-[#2c1a12] text-[#d2d4d1] flex flex-col items-center justify-center p-8 text-center outline-none"
			role="dialog"
			aria-modal="true"
			aria-labelledby="rotate-title"
			aria-describedby="rotate-text"
		>
			<svg
				className="w-24 h-24 mb-8 animate-pulse motion-reduce:animate-none text-[#c19a6b]"
				fill="none"
				stroke="currentColor"
				viewBox="0 0 24 24"
				aria-hidden="true"
			>
				<path
					strokeLinecap="round"
					strokeLinejoin="round"
					strokeWidth={2}
					d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
				/>
			</svg>
			<h2 id="rotate-title" className="text-2xl font-black uppercase tracking-widest mb-4">{t("game:orientationWarning.mejorEnHorizontal")}</h2>
			<p id="rotate-text" className="text-lg opacity-80">{t("game:orientationWarning.giraTuDispositivoParaVerLa")}</p>
			<button
				type="button"
				onClick={onDismiss}
				className="mt-8 px-5 py-3 border-2 border-[#d2d4d1] font-bold cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
			>{t("game:orientationWarning.seguirEnVertical")}</button>
		</div>
	);
}
