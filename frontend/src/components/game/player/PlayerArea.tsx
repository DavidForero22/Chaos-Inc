// src/components/game/player/PlayerArea.tsx
// Accesibilidad comprobada: SI

import { useEffect } from "react";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
import { PlayerActions } from "./PlayerActions.tsx";
import { PlayerHand } from "./PlayerHand.tsx";
import { PlayerStats } from "./PlayerStats.tsx";
import styles from "./PlayerArea.module.css";

export function PlayerArea() {
	const me = useGameStore((state) => state.gameData?.me);
	const { isDiscardMode, setIsDiscardMode } = useGameUIStore();
	const mustDiscard = me?.conditions.must_discard;

	// Un sabotaje te obliga a descartar
	useEffect(() => {
		if (mustDiscard && !isDiscardMode) setIsDiscardMode(true);
	}, [mustDiscard, isDiscardMode, setIsDiscardMode]);

	if (!me) return null;

	return (
		<section id="mi-lado" tabIndex={-1} aria-label="Área del Jugador" className={styles.area}>
			<PlayerStats me={me} />
			<PlayerHand />
			<PlayerActions />
		</section>
	);
}
