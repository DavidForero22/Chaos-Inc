// src/components/game/overlays/GameOverlayManager.tsx

import { useNavigate } from "react-router-dom";
import { useGameActions } from "../../../store/game/useGameActions.ts";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useRoomStore } from "../../../store/room/useRoomStore.ts";
import { RoleRevealModal } from "./RoleRevealModal.tsx";
import { GameOverModal } from "./game-over/GameOverModal.tsx";
import { LuckChallengeModal } from "./LuckChallengeModal.tsx";
import { DeathModal } from "./DeathModal.tsx";
import type { MyData, GameData } from "../../../types/live-game.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
import { useStageStore } from "../../../store/game/useStageStore.ts";
import { canAnimate } from "../animations/director.ts";
import { FinalBlow } from "../animations/FinalBlow.tsx";
import { ActingBossModal } from "./ActingBossModal.tsx";
import { useEffect, useState } from "react";

interface GameOverlayManagerProps {
	roomId: string;
	me: MyData;
	game: GameData["game"];
	isMyTurn: boolean;
	turnTimeLeft: number | null;
}

export function GameOverlayManager({
	roomId,
	me,
	game,
	isMyTurn,
	turnTimeLeft,
}: GameOverlayManagerProps) {
	const navigate = useNavigate();

	// Estados movidos a sus stores correspondientes
	const isFirstLoad = useRoomStore((state) => state.isFirstLoad);
	const setIsFirstLoad = useRoomStore((state) => state.setIsFirstLoad);
	const gameOver = useGameStore((state) => state.gameOver);
	const showActingBossModal = useGameUIStore(
		(state) => state.showActingBossModal,
	);
	const setShowActingBossModal = useGameUIStore(
		(state) => state.setShowActingBossModal,
	);
	const handleLuckResult = useGameUIStore((state) => state.handleLuckResult);

	const setBotPace = useGameActions((state) => state.setBotPace);

	const handleCloseRole = () => {
		setIsFirstLoad(false);
		if (game.is_solo) void setBotPace("begin");
	};

	const handleCloseGameOver = (destination: string) => {
		localStorage.removeItem("game_token");
		// Limpiar el roomId y resetear la sala
		useRoomStore.getState().resetRoomStore(false);
		navigate(destination);
	};

	// Primero se ve la mesa, y luego llega la carta
	const isStageBusy = useStageStore((state) => state.isBusy);
	// La partida se cierra con las viñetas del último golpe, si lo hubo
	const [hasSeenBlow, setHasSeenBlow] = useState(false);
	useEffect(() => {
		if (!gameOver) setHasSeenBlow(false);
	}, [gameOver]);
	const blow = gameOver && !hasSeenBlow && canAnimate() ? game.final_blow : null;

	const [showDeathModal, setShowDeathModal] = useState(false);
	useEffect(() => {
		const deathModalKey = `death_modal_shown:${roomId}`;

		if (me.is_dead) {
			const hasShownDeathModal = localStorage.getItem(deathModalKey);

			if (!hasShownDeathModal) {
				setShowDeathModal(true);
				localStorage.setItem(deathModalKey, "1");
			}
		} else {
			// En una sala de pruebas se puede volver, y que te eliminen otra vez
			setShowDeathModal(false);
			localStorage.removeItem(deathModalKey);
		}
	}, [me.is_dead, roomId]);

	// Espera a que la mesa se calme para salir, pero ya no se esconde con la siguiente animación
	const [isLetterOut, setIsLetterOut] = useState(false);
	useEffect(() => {
		if (!showDeathModal) setIsLetterOut(false);
		else if (!isStageBusy) setIsLetterOut(true);
	}, [showDeathModal, isStageBusy]);

	return (
		<>
			{isFirstLoad && !gameOver && (
				<RoleRevealModal
					me={me}
					game={game}
					isMyTurn={isMyTurn}
					turnTimeLeft={turnTimeLeft}
					onClose={handleCloseRole}
				/>
			)}

			{showActingBossModal && (
				<ActingBossModal onClose={() => setShowActingBossModal(false)} />
			)}

			{showDeathModal && isLetterOut && !gameOver && (
				<DeathModal
					onClose={() => setShowDeathModal(false)}
					killerName={me.killer_name ?? undefined}
					round={game.round_number}
					isSolo={game.is_solo}
				/>
			)}

			{blow && <FinalBlow blow={blow} players={[me, ...game.opponents]} onDone={() => setHasSeenBlow(true)} />}

			{gameOver && !blow && (
				<GameOverModal
					me={me}
					game={game}
					onLeave={handleCloseGameOver}
				/>
			)}

			{!gameOver && (
				<LuckChallengeModal
					roomId={roomId}
					colors={isMyTurn && me.luck_challenge ? me.luck_challenge : null}
					isMyTurn={isMyTurn}
					onResult={handleLuckResult}
				/>
			)}
		</>
	);
}
