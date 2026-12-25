// src/components/game/overlays/ActingBossModal.tsx
// Heredas el cargo de Jefe: un nombramiento interino que cuenta qué cambia.
// Accesibilidad comprobada: SI

import { useEffect } from "react";
import { playSound } from "../../../utils/sounds.ts";
import { MatchDialog } from "./MatchDialog.tsx";
import styles from "./ActingBossModal.module.css";
import { RichText } from "../../../i18n/RichText.tsx";
import { t } from "../../../i18n/index.ts";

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
					<p className={styles.sender}>{t("game:actingBossModal.chaosResourcesRecursosHumanos")}</p>
					<span className={`ar-sello ${styles.stamp}`} aria-hidden="true">{t("game:actingBossModal.enFunciones")}</span>
				</div>
				<h2 id="acting-boss-title" className={styles.title}>{t("game:actingBossModal.ahoraEresElJefe")}</h2>
				<p id="acting-boss-desc"><RichText text="game:actingBossModal.elJefeSeHaDesconectadoY" parts={[<span className="ar-marca" />]} /></p>
				<ul className={styles.changes}>
					<li><RichText text="game:actingBossModal.cuentasComoJefeMientrasDureGanas" parts={[<strong />]} /></li>
					<li><RichText text="game:actingBossModal.aguantasMasTuLimiteDeEstres" parts={[<strong />]} /></li>
					<li><RichText text="game:actingBossModal.unaCartaMasEnLaMano" parts={[<strong />]} /></li>
				</ul>
				<button type="button" className="ar-btn" onClick={onClose}>{t("game:actingBossModal.aceptarElPuesto")}</button>
			</div>
		</MatchDialog>
	);
}
