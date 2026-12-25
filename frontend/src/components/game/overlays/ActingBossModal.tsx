// src/components/game/overlays/ActingBossModal.tsx
// Heredas el cargo de Jefe: un nombramiento interino que cuenta qué cambia.
// Accesibilidad comprobada: SI

import { useEffect } from "react";
import { playSound } from "../../../utils/sounds.ts";
import { MatchDialog } from "./MatchDialog.tsx";
import styles from "./ActingBossModal.module.css";

interface ActingBossModalProps {
	onClose: () => void;
}

export function ActingBossModal({ onClose }: ActingBossModalProps) {
	useEffect(() => void playSound("boss"), []);

	return (
		<MatchDialog
			onClose={onClose}
			labelledBy="acting-boss-title"
			describedBy="acting-boss-desc"
			className={styles.sheet}
		>
			<div className={styles.content}>
				<div className={styles.head}>
					<p className={styles.sender}>Chaos Resources, Recursos Humanos</p>
					<span className={`ar-sello ${styles.stamp}`} aria-hidden="true">
						En funciones
					</span>
				</div>
				<h2 id="acting-boss-title" className={styles.title}>
					Ahora eres el Jefe
				</h2>
				<p id="acting-boss-desc">
					El Jefe se ha desconectado y ocupas su puesto{" "}
					<span className="ar-marca">hasta que vuelva</span>. Los demás saben que
					alguien ha heredado, pero no quién.
				</p>
				<ul className={styles.changes}>
					<li>
						<strong>Cuentas como Jefe:</strong> mientras dure, ganas con su bando.
					</li>
					<li>
						<strong>Aguantas más:</strong> tu límite de estrés pasa de 4 a 5.
					</li>
					<li>
						<strong>Una carta más</strong> en la mano al terminar el turno.
					</li>
				</ul>
				<button type="button" className="ar-btn" onClick={onClose}>
					Aceptar el puesto
				</button>
			</div>
		</MatchDialog>
	);
}
