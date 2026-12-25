// Recuento de experiencia de la partida (parte de la portada final).

import { useEffect, useState } from "react";
import type { XpSummary } from "../../../../types/xp";
import { useAuthStore } from "../../../../store/auth/useAuthStore";
import { getRankLabel } from "../../../../utils/experience";
import styles from "./GameOverModal.module.css";
import { t } from "../../../../i18n";

const WAIT_MS = 8000;

interface XpSummaryCardProps {
	summary?: XpSummary | null;
	hasWon: boolean;
}

export function XpSummaryCard({ summary, hasWon }: XpSummaryCardProps) {
	const isGuest = useAuthStore((s) => s.isGuest);
	const missing = !isGuest && !summary?.breakdown;
	const [late, setLate] = useState(false);

	// El recuento llega por su propio aviso, un poco después que el resultado
	useEffect(() => {
		if (!missing) return;
		const timer = setTimeout(() => setLate(true), WAIT_MS);
		return () => clearTimeout(timer);
	}, [missing]);

	if (isGuest) {
		return (
			<p className={styles.xpNote}>{t("game:xPSummaryCard.creaUnaCuentaParaGanar")}</p>
		);
	}

	if (!summary?.breakdown) {
		return (
			<p className={styles.xpNote} role="status">
				{late
					? t("game:xPSummaryCard.elRecuentoDeExperienciaNoHa")
					: t("game:xPSummaryCard.contandoTuExperiencia")}
			</p>
		);
	}

	const { breakdown, total_earned, account } = summary;
	const progress = account
		? Math.min(100, Math.round((account.xp_current / account.xp_needed) * 100))
		: 0;

	return (
		<div>
			<dl className={styles.xpList}>
				<div>
					<dt>{hasWon ? t("game:xPSummaryCard.victoria") : t("game:xPSummaryCard.derrota")}</dt>
					<dd>+{breakdown.base}</dd>
				</div>
				{breakdown.eliminations.xp > 0 && (
					<div>
						<dt>{t("game:xPSummaryCard.eliminaciones", { count: breakdown.eliminations.count })}</dt>
						<dd>+{breakdown.eliminations.xp}</dd>
					</div>
				)}
				{breakdown.mvp > 0 && (
					<div>
						<dt>{t("game:xPSummaryCard.masDanoDeLaPartida")}</dt>
						<dd>+{breakdown.mvp}</dd>
					</div>
				)}
				<div className={styles.xpTotal}>
					<dt>{t("game:xPSummaryCard.experiencia")}</dt>
					<dd>+{total_earned}</dd>
				</div>
			</dl>

			{account && (
				<>
					<p className={styles.level}>
						<strong>{t("game:xPSummaryCard.nivel", { level: account.level, level2: getRankLabel(account.level) })}</strong>
						<span>{t("game:xPSummaryCard.faltanParaElNivel", { xp_needed: account.xp_needed - account.xp_current, level: account.level + 1 })}</span>
					</p>
					<div
						className={styles.bar}
						role="progressbar"
						aria-valuenow={account.xp_current}
						aria-valuemin={0}
						aria-valuemax={account.xp_needed}
						aria-label={t("game:xPSummaryCard.progresoAlNivel", { level: account.level + 1 })}
					>
						<div style={{ width: `${progress}%` }} />
					</div>
				</>
			)}
		</div>
	);
}
