// src/components/game/animations/Stage.tsx
// La capa de las animaciones de la mesa: lo que vuela por encima y tu personaje, que solo sale para actuar.
// Es un adorno: lo que cuenta ya lo dicen las fichas, los avisos y el registro.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useShown, useStageStore } from "../../../store/game/useStageStore.ts";
import type { MyData } from "../../../types/live-game.ts";
import type { Mood } from "../../character/pieces.ts";
import { SeatedCharacter } from "./SeatedCharacter.tsx";
import { clearStage, setStageLayer, watchQuits } from "./director.ts";
import styles from "./Stage.module.css";

/** Asoma por detrás de tu ficha, como los rivales detrás de su cartel */
function MyBody({ me: actual }: { me: MyData }) {
	const me = useShown(actual);
	const [sheet, setSheet] = useState<DOMRect | null>(null);
	useLayoutEffect(() => {
		setSheet(document.querySelector("#mi-lado [data-lab-player]")?.getBoundingClientRect() ?? null);
	}, []);
	if (!sheet) return null;

	let mood: Mood | undefined;
	if (me.stageMood) mood = me.stageMood;
	else if (me.is_dead) mood = "despedido";
	else if (me.stress >= me.max_stress - 1) mood = "agobiado";
	return (
		<div className={styles.mine} style={{ left: sheet.left, top: sheet.top, width: sheet.width }}>
			<SeatedCharacter look={me.look} mood={mood} className={styles.myFigure} isMe />
		</div>
	);
}

export function Stage() {
	const layer = useRef<HTMLDivElement>(null);
	const me = useGameStore((state) => state.gameData?.me);
	const isMyBodyOut = useStageStore((state) => state.isMyBodyOut);

	useEffect(() => {
		setStageLayer(layer.current);
		const stopWatching = watchQuits();
		// En segundo plano no se dibuja: al volver, la mesa está ya al día
		const onHide = () => document.hidden && clearStage();
		document.addEventListener("visibilitychange", onHide);
		return () => {
			document.removeEventListener("visibilitychange", onHide);
			stopWatching();
			setStageLayer(null);
		};
	}, []);

	return (
		<div className={styles.stage} aria-hidden="true">
			{me && isMyBodyOut && <MyBody me={me} />}
			<div ref={layer} className={styles.layer} />
		</div>
	);
}
