// src/hooks/game/ui/useGameSounds.ts
// Los avisos con sonido de la mesa: te toca, te atacan y se acaba el tiempo. Los de las
// ventanas (rol, despido, final...) los pone cada ventana, para que vayan con su animación.

import { useEffect, useRef } from "react";
import { useAuth } from "../../auth/useAuth.ts";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useTimerStore } from "../../../store/game/useTimerStore.ts";
import { playSound } from "../../../utils/sounds.ts";

/** Segundos que quedan cuando avisa el reloj */
const TURN_HURRY = 10;
const RESPONSE_HURRY = 5;

export function useGameSounds(turnTimeLeft: number | null) {
	const { id: myId } = useAuth();

	// Mientras se conecta aún no se ve la mesa: la carpeta de tu rol suena antes que tu turno
	const isPlaying = useGameStore(({ gameData, isConnecting }) => {
		if (!gameData || isConnecting) return false;
		const { me, game } = gameData;
		return !(me.is_dead || game.game_over || game.effectively_over || game.ending_soon);
	});
	const isMyTurn = useGameStore(({ gameData }) => !!myId && String(gameData?.game.current_turn) === String(myId)) && isPlaying;
	const isAttacked = useGameStore(({ gameData }) => !!gameData?.me.combat_state.is_defending_single) && isPlaying;
	const mustRespond =
		useGameStore(({ gameData }) => !!gameData?.me.combat_state.is_defending_multi || !!gameData?.me.conditions.must_discard) && isPlaying;
	const isResponseEnding =
		useTimerStore((s) =>
			[s.singleAttackSecondsLeft, s.multiAttackSecondsLeft, s.sabotageSecondsLeft, s.luckChallengeSecondsLeft].some(
				(left) => left !== null && left > 0 && left <= RESPONSE_HURRY,
			),
		) && isPlaying;

	// Una vez por turno: el reloj se para y sigue si alguien tiene que responder
	const hasWarned = useRef(false);
	useEffect(() => {
		hasWarned.current = false;
		if (isMyTurn) void playSound("turn");
	}, [isMyTurn]);

	useEffect(() => {
		if (!isMyTurn || hasWarned.current || !turnTimeLeft || turnTimeLeft > TURN_HURRY) return;
		hasWarned.current = true;
		void playSound("hurry");
	}, [isMyTurn, turnTimeLeft]);

	useEffect(() => {
		if (isAttacked) void playSound("attack");
	}, [isAttacked]);

	useEffect(() => {
		if (mustRespond) void playSound("respond");
	}, [mustRespond]);

	useEffect(() => {
		if (isResponseEnding) void playSound("hurry");
	}, [isResponseEnding]);
}
