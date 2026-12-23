// src/components/game/overlays/GameOverlayManager.tsx

import { useNavigate } from "react-router-dom";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useRoomStore } from "../../../store/room/useRoomStore.ts";
import { RoleRevealModal } from "./RoleRevealModal.tsx";
import { GameOverModal } from "./game-over/GameOverModal.tsx";
import { LuckChallengeModal } from "./LuckChallengeModal.tsx";
import { DeathModal } from "./DeathModal.tsx";
import type { MyData, GameData } from "../../../types/live-game.ts";
import { useGameUIStore } from "../../../store/game/useGameUIStore.ts";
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
	const luckResult = useGameUIStore((state) => state.luckResult);
	const handleLuckResult = useGameUIStore((state) => state.handleLuckResult);

	const handleCloseGameOver = (destination: string) => {
		localStorage.removeItem("game_token");
		// Limpiar el roomId y resetear la sala
		useRoomStore.getState().resetRoomStore(false);
		navigate(destination);
	};

	const [showDeathModal, setShowDeathModal] = useState(false);
	useEffect(() => {
		if (me.is_dead) {
			const deathModalKey = `death_modal_shown:${roomId}`;
			const hasShownDeathModal = localStorage.getItem(deathModalKey);

			if (!hasShownDeathModal) {
				setShowDeathModal(true);
				localStorage.setItem(deathModalKey, "1");
			}
		}
	}, [me.is_dead, roomId]);

	return (
		<>
			{isFirstLoad && !gameOver && (
				<RoleRevealModal
					me={me}
					game={game}
					isMyTurn={isMyTurn}
					turnTimeLeft={turnTimeLeft}
					onClose={() => setIsFirstLoad(false)}
				/>
			)}

			{showActingBossModal && (
				<ActingBossModal onClose={() => setShowActingBossModal(false)} />
			)}

			{showDeathModal && !gameOver && (
				<DeathModal
					onClose={() => setShowDeathModal(false)}
					killerName={me.killer_name ?? undefined}
					round={game.round_number}
				/>
			)}

			{gameOver && (
				<GameOverModal
					me={me}
					game={game}
					onLeave={handleCloseGameOver}
				/>
			)}

			{isMyTurn && me.luck_challenge && luckResult === null && (
				<LuckChallengeModal
					roomId={roomId}
					colors={me.luck_challenge}
					onResult={handleLuckResult}
				/>
			)}
		</>
	);
}
