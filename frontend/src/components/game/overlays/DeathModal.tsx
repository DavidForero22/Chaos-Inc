// src/components/game/overlays/DeathModal.tsx
// Aviso de eliminación: una carta de despido.
// Accesibilidad comprobada: SI

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDialogFocus } from "../../../hooks/ui/useDialogFocus.ts";
import { useGameActions } from "../../../store/game/useGameActions.ts";
import { useRoomStore } from "../../../store/room/useRoomStore.ts";
import { playSound } from "../../../utils/sounds.ts";
import styles from "./DeathModal.module.css";
import { RichText } from "../../../i18n/RichText.tsx";
import { t } from "../../../i18n/index.ts";

interface DeathModalProps {
	onClose: () => void;
	killerName?: string;
	round: number;
	/** Contra bots se puede acelerar lo que queda, y al irse se acaba la partida */
	isSolo: boolean;
}

export function DeathModal({ onClose, killerName, round, isSolo }: DeathModalProps) {
	const navigate = useNavigate();
	const letterRef = useRef<HTMLDivElement>(null);
	// La ronda en la que caíste: la partida sigue avanzando con la carta abierta
	const [deathRound] = useState(round);

	useDialogFocus(letterRef);
	useEffect(() => void playSound("dismissed"), []);

	const setBotPace = useGameActions((state) => state.setBotPace);
	const handlePace = (pace: "fast" | "end") => {
		onClose();
		void setBotPace(pace);
	};

	const handleLeaveGame = async () => {
		// Contra bots hay que avisar: sin nadie mirando, la sala se cierra
		if (isSolo) await useRoomStore.getState().leaveRoom().catch(() => {});
		// Limpiar la partida y salir usando useRoomStore
		localStorage.removeItem("game_token");
		useRoomStore.getState().resetRoomStore(false);
		navigate("/");
	};

	return (
		<div className={styles.overlay} data-archivo>
			<div
				ref={letterRef}
				className={styles.letter}
				role="dialog"
				aria-modal="true"
				aria-labelledby="death-title"
				aria-describedby="death-desc"
				tabIndex={-1}
			>
				<div className={styles.head}>
					<p className={styles.sender}>{t("game:deathModal.chaosResources")}<br />{t("game:deathModal.recursosHumanos")}</p>
					<span className={`ar-sello ${styles.stamp}`} aria-hidden="true">{t("game:deathModal.despedido")}</span>
				</div>

				<h2 id="death-title" className={styles.title}>{t("game:deathModal.hasSidoEliminado")}</h2>

				<p id="death-desc" className={styles.text}>
					{killerName ? (
						<RichText
							text={deathRound > 0 ? "game:deathModal.despedidaRonda" : "game:deathModal.despedida"}
							values={{ killerName, round: deathRound }}
							parts={[<strong />]}
						/>
					) : (
						t(deathRound > 0 ? "game:deathModal.despedidaRondaEstres" : "game:deathModal.despedidaEstres", { round: deathRound })
					)}
				</p>

				<div className={styles.actions}>
					{isSolo ? (
						<>
							<button type="button" className="ar-btn" onClick={() => handlePace("fast")}>{t("game:deathModal.verloACamaraRapida")}</button>
							<button type="button" className="ar-btn ar-btn--sec" onClick={() => handlePace("end")}>{t("game:deathModal.saltarAlResultado")}</button>
						</>
					) : (
						<button type="button" className="ar-btn" onClick={onClose}>{t("game:deathModal.quedarmeAMirar")}</button>
					)}
					<button type="button" className="ar-btn ar-btn--sec" onClick={handleLeaveGame}>{t("game:deathModal.irmeDeLaPartida")}</button>
				</div>
				<p className={styles.hint}>{t(isSolo ? "game:deathModal.siTeVasSeAcaba" : "game:deathModal.siTeVasTuResultadoSe")}</p>
			</div>
		</div>
	);
}
