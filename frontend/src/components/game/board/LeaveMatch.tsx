// src/components/game/board/LeaveMatch.tsx
// Botón de abandonar y su confirmación, con aspecto de ventana antigua.
// Accesibilidad comprobada: SI

import { useCallback, useState } from "react";
import { FaDoorOpen } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useGameStore } from "../../../store/game/useGameStore.ts";
import { useRoomStore } from "../../../store/room/useRoomStore";
import { logWithTime } from "../../../utils/logger.ts";
import { MatchDialog } from "../overlays/MatchDialog.tsx";
import styles from "./LeaveMatch.module.css";
import { RichText } from "../../../i18n/RichText.tsx";
import { t } from "../../../i18n/index.ts";

export function LeaveMatch() {
	const [isOpen, setIsOpen] = useState(false);
	const [isLeaving, setIsLeaving] = useState(false);

	const isDead = useGameStore((state) => state.gameData?.me.is_dead ?? false);
	const isSolo = useGameStore((state) => state.gameData?.game.is_solo ?? false);
	const leaveRoom = useRoomStore((state) => state.leaveRoom);
	const navigate = useNavigate();

	const handleClose = useCallback(() => setIsOpen(false), []);

	const handleConfirm = async () => {
		if (isLeaving) return;
		setIsLeaving(true);
		try {
			await leaveRoom();
		} catch (error) {
			logWithTime(
				"LeaveMatch.tsx::handleConfirm() - Error al abandonar la sala: ",
				error,
				"error",
			);
		}
		navigate("/");
	};

	return (
		<>
			<button
				type="button"
				onClick={() => setIsOpen(true)}
				aria-label={t("game:leaveMatch.abandonarPartida")}
				aria-haspopup="dialog"
				aria-expanded={isOpen}
				className="bg-red-700 hover:bg-red-600 text-white rounded-md border-2 border-red-900 shadow-md transition-colors flex items-center justify-center h-10 w-10 relative"
				title={t("game:leaveMatch.abandonarPartida")}
			>
				<FaDoorOpen className="w-5 h-5" aria-hidden="true" />
			</button>

			{isOpen && (
				<MatchDialog
					onClose={handleClose}
					labelledBy="leave-match-title"
					describedBy="leave-match-desc"
					className={styles.window}
				>
					<div className={styles.bar}>
						<h2 id="leave-match-title">{t("game:leaveMatch.teVasDeLaPartida")}</h2>
						<button
							type="button"
							className={styles.close}
							onClick={handleClose}
							aria-label={t("game:leaveMatch.cerrar")}
							title={t("game:leaveMatch.cerrar")}
						>
							<span aria-hidden="true">×</span>
						</button>
					</div>
					<div className={styles.body}>
						<p id="leave-match-desc">
							{isSolo && !isDead ? (
								t("game:leaveMatch.contraBotsSeAcaba")
							) : isDead ? (
								t("game:leaveMatch.yaNoJuegasTuResultadoSe")
							) : (
								<><RichText text="game:leaveMatch.laPartidaSigueSinTiPuedes" parts={[<strong />]} /></>
							)}
						</p>
						<div className={styles.actions}>
							<button type="button" className={styles.button} onClick={handleClose}>
								{isDead ? t("game:leaveMatch.seguirMirando") : t("game:leaveMatch.seguirJugando")}
							</button>
							<button
								type="button"
								className={styles.button}
								onClick={handleConfirm}
								disabled={isLeaving}
							>
								{isLeaving ? t("game:leaveMatch.saliendo") : t("game:leaveMatch.irmeDeLaPartida")}
							</button>
						</div>
					</div>
				</MatchDialog>
			)}
		</>
	);
}
