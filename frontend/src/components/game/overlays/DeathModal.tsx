// src/components/game/overlays/DeathModal.tsx
// Aviso de eliminación: una carta de despido.
// Accesibilidad comprobada: SI

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDialogFocus } from "../../../hooks/ui/useDialogFocus.ts";
import { useRoomStore } from "../../../store/room/useRoomStore.ts";
import { playSound } from "../../../utils/sounds.ts";
import styles from "./DeathModal.module.css";

interface DeathModalProps {
	onClose: () => void;
	killerName?: string;
	round: number;
}

export function DeathModal({ onClose, killerName, round }: DeathModalProps) {
	const navigate = useNavigate();
	const letterRef = useRef<HTMLDivElement>(null);
	// La ronda en la que caíste: la partida sigue avanzando con la carta abierta
	const [deathRound] = useState(round);

	useDialogFocus(letterRef);
	useEffect(() => void playSound("dismissed"), []);

	const handleLeaveGame = () => {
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
					<p className={styles.sender}>
						Chaos Resources
						<br />
						Recursos Humanos
					</p>
					<span className={`ar-sello ${styles.stamp}`} aria-hidden="true">
						Despedido
					</span>
				</div>

				<h2 id="death-title" className={styles.title}>
					Has sido eliminado
				</h2>

				<p id="death-desc" className={styles.text}>
					Tu contrato queda rescindido{deathRound > 0 && ` en la ronda ${deathRound}`}{" "}
					{killerName ? (
						<>
							por decisión de <strong>{killerName}</strong>.
						</>
					) : (
						"por exceso de estrés."
					)}{" "}
					Deja la grapadora donde estaba.
				</p>

				<div className={styles.actions}>
					<button type="button" className="ar-btn" onClick={onClose}>
						Quedarme a mirar
					</button>
					<button type="button" className="ar-btn ar-btn--sec" onClick={handleLeaveGame}>
						Irme de la partida
					</button>
				</div>
				<p className={styles.hint}>
					Si te vas, tu resultado se guarda igual cuando termine.
				</p>
			</div>
		</div>
	);
}
