// src/pages/GameBoardPage.tsx

import { useParams } from "react-router-dom";
import { useLiveGame } from "../hooks/game/core/useLiveGame.ts";
import { useGameBoard } from "../hooks/game/core/useGameBoard.ts";
import { useGameTimers } from "../hooks/game/core/useGameTimers.ts";

import { OpponentsBoard } from "../components/game/board/OpponentsBoard.tsx";
import { PlayerArea } from "../components/game/player/PlayerArea.tsx";
import { Stage } from "../components/game/animations/Stage.tsx";
import { GameLog } from "../components/game/board/GameLog.tsx";
import { Office, OfficeInfo, OfficeTools } from "../components/game/board/Office.tsx";
import { TurnSign } from "../components/game/board/TurnSign.tsx";
import { GameOverlayManager } from "../components/game/overlays/GameOverlayManager.tsx";
import { OrientationWarning } from "../components/game/ui/OrientationWarning.tsx";
import { IconGuide } from "../components/game/board/IconGuide.tsx";
import { SettingsButton } from "../components/ui/SettingsButton.tsx";
import { LeaveMatch } from "../components/game/board/LeaveMatch.tsx";
import { NotificationStack } from "../components/game/ui/NotificationStack.tsx";
import { DebugTools } from "../components/game/overlays/debug/DebugTools.tsx";
import { useTurnAlert } from "../hooks/game/ui/useTurnAlert.ts";
import { useGameSounds } from "../hooks/game/ui/useGameSounds.ts";
import { LogoLoader } from "../components/ui/Logo.tsx";
import { useInfoModeGuard } from "../hooks/game/ui/useInfoModeGuard.ts";
import { t } from "../i18n/index.ts";

export default function GameBoardPage() {
	const { id } = useParams();
	const roomId = id!;

	const { isConnecting } = useLiveGame(roomId);
	const timers = useGameTimers();
	const board = useGameBoard();

	useInfoModeGuard();
	useTurnAlert();
	useGameSounds(timers.turnTimeLeft);

	if (isConnecting || !board.gameData || !board.me || !board.game) {
		return (
			<main
				className="flex flex-col items-center justify-center h-screen bg-[#393e42] text-white"
				role="status"
				aria-live="polite"
				aria-label={t("game:gameBoardPage.conectandoAlJuego")}
				aria-busy="true"
			>
				<LogoLoader />
				<h2 className="mt-4 text-xl font-bold text-center tracking-widest uppercase [font-family:var(--ar-titulo)]">{t("game:gameBoardPage.conectandoALaMesa")}</h2>
			</main>
		);
	}

	return (
		<Office label={t("game:gameBoardPage.tableroDeJuegoSalaDeCaos")}>
			<GameOverlayManager
				roomId={roomId}
				me={board.me}
				game={board.game}
				isMyTurn={board.isMyTurn}
				turnTimeLeft={timers.turnTimeLeft}
			/>

			<OpponentsBoard />
			<TurnSign {...timers} />
			<PlayerArea />
			<Stage />

			<OfficeInfo
				room={t("game:gameBoardPage.sala", { roomId })}
				round={board.game.round_number}
				deck={board.game.deck_count}
			/>
			<OfficeTools>
				<LeaveMatch />
				<GameLog />
				<IconGuide />
				<SettingsButton />
				<DebugTools roomId={roomId} />
			</OfficeTools>

			<NotificationStack />
			<OrientationWarning />
		</Office>
	);
}
