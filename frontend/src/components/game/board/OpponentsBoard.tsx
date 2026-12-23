// src/components/game/board/OpponentsBoard.tsx
// Los rivales, sentados alrededor de la mesa en su orden real: el turno corre de
// izquierda a derecha y la distancia se cuenta por asientos.
// Accesibilidad comprobada: SI

import { useEffect, useMemo, useRef } from "react";
import { useAuth } from "../../../hooks/auth/useAuth.ts";
import { useGameActions } from "../../../store/game/useGameActions.ts";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
import { assignLooks } from "../character/look.ts";
import { OpponentCard } from "./OpponentCard.tsx";
import styles from "./OpponentsBoard.module.css";

/** Qué asientos se ocupan según cuántos rivales haya */
const SEATS: Record<number, number[]> = {
	1: [2],
	2: [0, 4],
	3: [0, 2, 4],
	4: [0, 1, 3, 4],
	5: [0, 1, 2, 3, 4],
};

export function OpponentsBoard() {
	const { id: myId } = useAuth();
	const gameData = useGameStore((state) => state.gameData);
	const playTurn = useGameActions((state) => state.playTurn);
	const { selectedCardId, setSelectedCardId, sacrificeCardId, clearSacrifice } = useGameUIStore();
	const listRef = useRef<HTMLUListElement>(null);

	const me = gameData?.me;
	const opponents = gameData?.game.opponents ?? [];
	const isMyTurn = !!gameData && String(gameData.game.current_turn) === String(myId);
	const selectedCard = me?.cards.find((c) => c.id === selectedCardId) ?? null;
	const isAiming = isMyTurn && selectedCard?.target === "opponent";

	const ids = [me?.id, ...opponents.map((o) => o.id)].filter(Boolean).join(",");
	const looks = useMemo(() => assignLooks(ids.split(",")), [ids]);

	// Al apuntar, el foco salta al primer rival al que se llega
	useEffect(() => {
		if (!isAiming) return;
		const timer = setTimeout(() => {
			listRef.current?.querySelector<HTMLButtonElement>("[data-target] button")?.focus();
		}, 50);
		return () => clearTimeout(timer);
	}, [isAiming, selectedCardId, sacrificeCardId]);

	if (!gameData || !myId) return null;

	const handleAction = async (targetId: string, isOnline: boolean, perkKey?: string) => {
		if (!isMyTurn || !selectedCardId || !isOnline) return;
		const success = await playTurn(selectedCardId, targetId, perkKey, sacrificeCardId || undefined);

		if (success) {
			setSelectedCardId(null);
			clearSacrifice();
		}
	};

	const seats = SEATS[Math.min(opponents.length, 5)] ?? [];

	return (
		<ul ref={listRef} className={styles.rivals} aria-label="Rivales, en el orden en que se sientan">
			{opponents.map((player, i) => (
				<li key={player.id} className={`${styles.seat} ${styles[`seat${seats[i] ?? 2}`]}`}>
					<OpponentCard
						player={player}
						look={looks[String(player.id)]}
						isMyTurn={isMyTurn}
						selectedCard={selectedCard}
						onAction={handleAction}
					/>
				</li>
			))}
		</ul>
	);
}
