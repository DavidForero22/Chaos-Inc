// src/components/game/overlays/game-over/Payslip.tsx
// La nómina de la partida: lo que has ganado y cómo queda tu nivel. Sale de la impresora en MatchIntro
// y acaba pegada con celofán en el periódico.

import type { Ref } from "react";
import type { XpSummary } from "../../../../types/xp";
import { getLevelProgress, getRankLabel } from "../../../../utils/experience";
import { Character } from "../../../character/Character";
import { levelOutfits, type CharacterLook } from "../../../character/pieces";
import styles from "./Payslip.module.css";
import { t } from "../../../../i18n";
import { formatNumber } from "../../../../i18n/format.ts";

interface PayslipProps {
	summary: XpSummary;
	hasWon: boolean;
	look: CharacterLook | null | undefined;
	/** Experiencia contada hasta ahora; sin él, toda */
	counted?: number;
	/** Pegada en el periódico */
	isTaped?: boolean;
	ref?: Ref<HTMLDivElement>;
}

export function Payslip({ summary, hasWon, look, counted = summary.total_earned, isTaped, ref }: PayslipProps) {
	const { breakdown, total_earned, share, account } = summary;
	const before = account ? getLevelProgress(account.total_xp - total_earned) : null;
	const now = account ? getLevelProgress(account.total_xp - total_earned + counted) : null;
	const hasLevelledUp = !!before && !!now && now.level > before.level;
	const hasNewRank = hasLevelledUp && getRankLabel(now.level) !== getRankLabel(before.level);
	const outfits = before && account ? levelOutfits(before.level, getLevelProgress(account.total_xp).level) : [];

	return (
		<div ref={ref} className={`${styles.payslip} ${isTaped ? styles.taped : ""}`} data-payslip>
			<div className={styles.sheet}>
				<div className={styles.top}>
					<dl className={styles.lines}>
						<div data-line>
							<dt>{hasWon ? t("game:xPSummaryCard.victoria") : t("game:xPSummaryCard.derrota")}</dt>
							<dd>+{breakdown.base}</dd>
						</div>
						{breakdown.eliminations.xp > 0 && (
							<div data-line>
								<dt>{t("game:xPSummaryCard.eliminaciones", { count: breakdown.eliminations.count })}</dt>
								<dd>+{breakdown.eliminations.xp}</dd>
							</div>
						)}
						{breakdown.mvp > 0 && (
							<div data-line>
								<dt>{t("game:xPSummaryCard.masDano")}</dt>
								<dd>+{breakdown.mvp}</dd>
							</div>
						)}
						<div className={styles.total} data-line>
							<dt>{t("game:xPSummaryCard.experiencia")}</dt>
							<dd>+{Math.round(counted)}</dd>
						</div>
					</dl>
					{now && (
						<p className={styles.level}>
							<span>{t("game:xPSummaryCard.nivel")}</span>
							<strong key={now.level}>{now.level}</strong>
							<span>{getRankLabel(now.level)}</span>
						</p>
					)}
				</div>

				{share < 100 && <p className={styles.missing} data-line>{t("game:xPSummaryCard.pocasPersonas", { share })}</p>}

				{now && (
					<>
						<div
							className={styles.bar}
							role="progressbar"
							aria-valuenow={Math.round(now.isMaxLevel ? 100 : now.xpCurrent)}
							aria-valuemin={0}
							aria-valuemax={now.isMaxLevel ? 100 : now.xpNeeded}
							aria-label={now.isMaxLevel ? t("game:xPSummaryCard.nivelMaximo") : t("game:xPSummaryCard.progresoAlNivel", { level: now.level + 1 })}
						>
							<div style={{ transform: `scaleX(${now.isMaxLevel ? 1 : now.xpCurrent / now.xpNeeded})` }} />
						</div>
						<p className={styles.missing} data-line="last">
							{now.isMaxLevel
								? t("game:xPSummaryCard.nivelMaximo")
								: t("game:xPSummaryCard.faltanParaElNivel", { xp_needed: formatNumber(Math.ceil(now.xpNeeded - now.xpCurrent)), level: now.level + 1 })}
						</p>
					</>
				)}

				{/* Hasta que la barra no llega a su nivel, el papel sale en blanco: es una sorpresa */}
				{outfits.map(({ value, label, level }) => (
					<p key={value} data-outfit className={`${styles.outfit} ${now && now.level < level ? styles.unknown : ""}`}>
						<Character look={look && { ...look, outfit: value }} view="outfit" />
						<span>
							{t("game:xPSummaryCard.nuevoTraje")} <strong>{label}</strong>
						</span>
					</p>
				))}
			</div>

			{hasLevelledUp && (
				<strong key={now.level} className={`${styles.levelUp} ${outfits.length ? styles.overOutfit : ""}`}>
					{hasNewRank ? t("game:xPSummaryCard.ascenso") : t("game:xPSummaryCard.subesDeNivel")}
				</strong>
			)}

			{isTaped && [0, 1, 2].map((i) => <i key={i} className={styles.tape} aria-hidden="true" />)}
		</div>
	);
}
