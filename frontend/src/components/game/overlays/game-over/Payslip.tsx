// src/components/game/overlays/game-over/Payslip.tsx
// La nómina de la partida: la experiencia y las monedas que has ganado, cómo queda tu nivel y tu saldo. Sale de la impresora en MatchIntro
// y acaba pegada con celofán en el periódico.

import type { Ref } from "react";
import type { CoinSummary, XpSummary } from "../../../../types/xp";
import { getLevelProgress, getRankLabel } from "../../../../utils/experience";
import { Photo } from "../../../character/Photo";
import { Coin } from "../../../character/Coin";
import { levelFrames, toLook, type CharacterLook } from "../../../character/pieces";
import styles from "./Payslip.module.css";
import { t } from "../../../../i18n";
import { formatNumber } from "../../../../i18n/format.ts";

interface PayslipProps {
	summary: XpSummary;
	coins?: CoinSummary | null;
	hasWon: boolean;
	look: CharacterLook | null | undefined;
	/** Experiencia contada hasta ahora; sin él, toda */
	counted?: number;
	/** Monedas sumadas al saldo hasta ahora; sin él, todas */
	paid?: number;
	/** Pegada en el periódico */
	isTaped?: boolean;
	ref?: Ref<HTMLDivElement>;
}

/** Una cantidad de la nómina. Lo que no paga nada se queda en blanco */
const Amount = ({ value, unit, isTotal }: { value: number; unit: string; isTotal?: boolean }) => (
	<dd>
		{(value > 0 || isTotal) && (
			<>
				+{formatNumber(value)} <span className="sr-only">{unit}</span>
			</>
		)}
	</dd>
);

export function Payslip({ summary, coins, hasWon, look, counted = summary.total_earned, paid = coins?.total_earned ?? 0, isTaped, ref }: PayslipProps) {
	const { breakdown, total_earned, share, account } = summary;
	const before = account ? getLevelProgress(account.total_xp - total_earned) : null;
	const now = account ? getLevelProgress(account.total_xp - total_earned + counted) : null;
	const hasLevelledUp = !!before && !!now && now.level > before.level;
	const hasNewRank = hasLevelledUp && getRankLabel(now.level) !== getRankLabel(before.level);
	const frames = before && account ? levelFrames(before.level, getLevelProgress(account.total_xp).level) : [];

	const extra = coins?.breakdown;
	const rows = [
		{ label: hasWon ? t("game:xPSummaryCard.victoria") : t("game:xPSummaryCard.derrota"), xp: breakdown.base, money: extra ? extra.finish + extra.win : 0 },
		{ label: t("game:xPSummaryCard.eliminaciones", { count: breakdown.eliminations.count }), xp: breakdown.eliminations.xp, money: extra?.eliminations.coins ?? 0 },
		{ label: t("game:xPSummaryCard.masDano"), xp: breakdown.mvp, money: extra?.mvp ?? 0 },
		{ label: t("game:xPSummaryCard.primeraPartida"), xp: 0, money: extra?.first_match ?? 0 },
		{ label: t("game:xPSummaryCard.logrosNuevos", { count: extra?.achievements.count ?? 0 }), xp: 0, money: extra?.achievements.coins ?? 0 },
		{ label: t("game:xPSummaryCard.rangoNuevo"), xp: 0, money: extra?.ranks.coins ?? 0 },
	].filter(({ xp, money }) => xp > 0 || money > 0);

	return (
		<div ref={ref} className={`${styles.payslip} ${isTaped ? styles.taped : ""}`} data-payslip>
			<div className={styles.sheet}>
				{coins && (
					<p className={styles.columns} aria-hidden="true">
						<span>{t("game:xPSummaryCard.experiencia")}</span>
						<span>{t("game:xPSummaryCard.monedas")}</span>
					</p>
				)}
				<dl className={`${styles.lines} ${coins ? styles.twoColumns : ""}`}>
					{rows.map(({ label, xp, money }) => (
						<div key={label} data-line>
							<dt>{label}</dt>
							<Amount value={xp} unit={t("game:xPSummaryCard.experiencia")} />
							{coins && <Amount value={money} unit={t("game:xPSummaryCard.monedas")} />}
						</div>
					))}
					<div className={styles.total} data-line>
						<dt>{t(coins ? "game:xPSummaryCard.total" : "game:xPSummaryCard.experiencia")}</dt>
						<Amount value={Math.round(counted)} unit={t("game:xPSummaryCard.experiencia")} isTotal />
						{coins && <Amount value={coins.total_earned} unit={t("game:xPSummaryCard.monedas")} isTotal />}
					</div>
				</dl>

				{share < 100 && <p className={styles.missing} data-line>{t(coins ? "game:xPSummaryCard.pocasPersonasPaga" : "game:xPSummaryCard.pocasPersonas", { share })}</p>}
				{coins?.short && <p className={styles.missing} data-line>{t("game:xPSummaryCard.mediaJornada")}</p>}

				{now && (
					<div className={styles.progress}>
						<p className={styles.level}>
							<span>
								{t("game:xPSummaryCard.nivel")} <strong key={now.level}>{now.level}</strong>
							</span>
							<span>{getRankLabel(now.level)}</span>
						</p>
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
						<p className={styles.missing} data-line={coins ? "" : "last"}>
							{now.isMaxLevel
								? t("game:xPSummaryCard.nivelMaximo")
								: t("game:xPSummaryCard.faltanParaElNivel", { xp_needed: formatNumber(Math.ceil(now.xpNeeded - now.xpCurrent)), level: now.level + 1 })}
						</p>
						{hasLevelledUp && (
							<strong key={now.level} className={styles.levelUp}>
								{hasNewRank ? t("game:xPSummaryCard.ascenso") : t("game:xPSummaryCard.subesDeNivel")}
							</strong>
						)}
					</div>
				)}

				{/* Hasta que la barra no llega a su nivel, el papel sale en blanco: es una sorpresa */}
				{frames.map(({ value, label, level }) => (
					<p key={value} data-frame className={`${styles.frame} ${now && now.level < level ? styles.unknown : ""}`}>
						<Photo look={{ ...toLook(look), frame: value }} frame="full" />
						<span>
							{t("game:xPSummaryCard.nuevoMarco")} <strong>{label}</strong>
						</span>
					</p>
				))}

				{/* Lo último: el saldo, que sube cuando la barra ya se ha llenado */}
				{coins && (
					<p className={styles.balance} data-balance>
						<Coin />
						<span>{t("game:xPSummaryCard.tusMonedas")}</span>
						<strong>{formatNumber(Math.round(coins.balance - coins.total_earned + paid))}</strong>
					</p>
				)}
			</div>

			{isTaped && [0, 1, 2].map((i) => <i key={i} className={styles.tape} aria-hidden="true" />)}
		</div>
	);
}
