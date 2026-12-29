// src/components/game/animations/FinalBlow.tsx
// El golpe que cierra la partida (finalBlow.ts). Se puede saltar, y con «menos movimiento» no sale: se va
// directo al resultado. Va fuera de la mesa, porque a la mesa la mueve la cámara.
// Accesibilidad comprobada: SI

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { BasePlayer, FinalBlow as Blow } from "../../../types/live-game.ts";
import { stopSounds } from "../../../utils/sounds.ts";
import { clearStage, playFinalBlow } from "./director.ts";
import styles from "./FinalBlow.module.css";
import { t } from "../../../i18n/index.ts";

interface FinalBlowProps {
	blow: Blow;
	players: Pick<BasePlayer, "id" | "name">[];
	onDone: () => void;
}

export function FinalBlow({ blow, players, onDone }: FinalBlowProps) {
	const page = useRef<HTMLDivElement>(null);
	const skip = useRef<HTMLButtonElement>(null);
	const done = useRef(onDone);
	done.current = onDone;
	const { card_id, potato, source, target } = blow;
	const nameOf = (id: string | number) => players.find((player) => String(player.id) === String(id))?.name ?? "";

	useEffect(() => {
		let isGone = false;
		skip.current?.focus({ preventScroll: true });
		// Acabe, falle o se corte, siempre se pasa al resultado
		void playFinalBlow({ card_id, potato, source, target }, page.current!).finally(() => !isGone && done.current());
		const onKey = (event: KeyboardEvent) => event.key === "Escape" && done.current();
		window.addEventListener("keydown", onKey);
		return () => {
			isGone = true;
			window.removeEventListener("keydown", onKey);
			clearStage();
		};
	}, [card_id, potato, source, target]);

	const leave = () => {
		stopSounds();
		onDone();
	};

	return createPortal(
		<div className={styles.page}>
			<p className="sr-only" role="status">
				{t("game:finalBlow.summary", { source: nameOf(source), target: nameOf(target) })}
			</p>
			<div ref={page} className={styles.scene} aria-hidden="true" />
			{/* Se pulsa en cualquier sitio: el botón ocupa toda la pantalla */}
			<button ref={skip} type="button" className={styles.skip} onClick={leave}>
				{t("game:finalBlow.skip")}
			</button>
		</div>,
		document.body,
	);
}
