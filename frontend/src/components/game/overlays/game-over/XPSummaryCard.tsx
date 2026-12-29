// Recuento de experiencia de la partida (parte de la portada final).

import { useEffect, useState } from "react";
import type { CoinSummary, XpSummary } from "../../../../types/xp";
import { useAuthStore } from "../../../../store/auth/useAuthStore";
import type { CharacterLook } from "../../../character/pieces";
import { Payslip } from "./Payslip";
import styles from "./GameOverModal.module.css";
import { t } from "../../../../i18n";

const WAIT_MS = 8000;

interface XpSummaryCardProps {
	summary?: XpSummary | null;
	coins?: CoinSummary | null;
	hasWon: boolean;
	look: CharacterLook | null | undefined;
}

export function XpSummaryCard({ summary, coins, hasWon, look }: XpSummaryCardProps) {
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

	return <Payslip summary={summary} coins={coins} hasWon={hasWon} look={look} isTaped />;
}
