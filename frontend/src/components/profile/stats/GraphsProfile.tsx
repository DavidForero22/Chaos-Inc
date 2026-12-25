// src/components/profile/GraphsProfile.tsx
// Accesibilidad comprobada: SI

import { lazy, Suspense, useState } from "react";
import type { GameRecord } from "../../../types/api.ts";
import { useProfileStats } from "../../../hooks/profile/useProfileStats.ts";
import styles from "./GraphsProfile.module.css";
import viewStyles from "../RegisteredProfileView.module.css";
import { t } from "../../../i18n/index.ts";

// Las gráficas pesan mucho: se descargan la primera vez que se abren
const AdvancedCharts = lazy(() => import("./graphs/AdvancedCharts"));

interface GraphsProfileProps {
	games: GameRecord[];
	user: string | null | undefined;
}

export default function GraphsProfile({ games, user }: GraphsProfileProps) {
	const [isExpanded, setIsExpanded] = useState(false);
	const [wasOpened, setWasOpened] = useState(false);
	const stats = useProfileStats(games, user);
	const { basicStats, totalGames } = stats;

	return (
		<section aria-labelledby="stats-title">
			<h1 className={viewStyles.sectionTitle} id="stats-title">{t("profile:graphsProfile.estadisticasDelJugador")}</h1>

			<div className={viewStyles.section}>
				{/* ── KPIs como lista de definición ── */}
				<dl className={styles.statsGrid}>
					<div className={styles.statRow}>
						<dt className={styles.statLabel}>{t("profile:graphsProfile.partidasJugadas")}</dt>
						<dd className={styles.statValue}>{totalGames}</dd>
					</div>
					<div className={styles.statRow}>
						<dt className={styles.statLabel}>{t("profile:graphsProfile.victoriasRegistradas")}</dt>
						<dd className={`${styles.statValue} ${styles.statValueHighlight}`}>
							{basicStats.wins}
						</dd>
					</div>
					<div className={styles.statRow}>
						<dt className={styles.statLabel}>{t("profile:graphsProfile.jugadoresEliminados")}</dt>
						<dd className={styles.statValue}>{basicStats.eliminations}</dd>
					</div>
					<div className={styles.statRow}>
						<dt className={styles.statLabel}>{t("profile:graphsProfile.derrotasRegistradas")}</dt>
						<dd className={styles.statValue}>{totalGames - basicStats.wins}</dd>
					</div>
					<div className={styles.statRow}>
						<dt className={styles.statLabel}>{t("profile:graphsProfile.danoInfligidoTotal")}</dt>
						<dd className={styles.statValue}>{basicStats.damage}</dd>
					</div>
					<div className={styles.statRow}>
						<dt className={styles.statLabel}>{t("profile:graphsProfile.danoRecibidoTotal")}</dt>
						<dd className={styles.statValue}>{basicStats.received}</dd>
					</div>
					<div className={styles.statRow}>
						<dt className={styles.statLabel}>{t("profile:graphsProfile.cartasUsadas")}</dt>
						<dd className={styles.statValue}>{basicStats.cards}</dd>
					</div>
					<div className={styles.statRow}>
						<dt className={styles.statLabel}>{t("profile:graphsProfile.curacionAplicadaTotal")}</dt>
						<dd className={styles.statValue}>{basicStats.healing}</dd>
					</div>
				</dl>

				{/* ── Botón de expansión con aria ── */}
				<button
					className={styles.expandBtn}
					onClick={() => {
						setWasOpened(true);
						setIsExpanded((v) => !v);
					}}
					aria-expanded={isExpanded}
					aria-controls="advanced-stats"
				>
					{isExpanded
						? t("profile:graphsProfile.cerrarEstadisticasAvanzadas")
						: t("profile:graphsProfile.abrirEstadisticasAvanzadas")}
				</button>

				{/* ── Contenedor expandible con animación fluida ── */}
				<div
					id="advanced-stats"
					className={`${styles.expandableWrapper} ${isExpanded ? styles.open : ""}`}
					role="region"
					aria-label={t("profile:graphsProfile.estadisticasAvanzadas")}
					aria-hidden={!isExpanded}
				>
					<div className={styles.expandedContentInner}>
						<div className={styles.chartsContainer}>
							{totalGames === 0 ? (
								<div className={styles.noData} role="status" aria-live="polite">
									<span className={styles.noDataStamp}>{t("profile:graphsProfile.sinDatos")}</span>
									<p className={styles.noDataText}>{t("profile:graphsProfile.historialVacioNoSeHanRegistrado")}</p>
									<p className={styles.noDataSub}>{t("profile:graphsProfile.juegaAlMenosUnaPartidaPara")}</p>
								</div>
							) : (
								wasOpened && (
									<Suspense
										fallback={<p className={styles.noDataText} role="status">{t("profile:graphsProfile.cargandoGraficas")}</p>}
									>
										<AdvancedCharts stats={stats} user={user} />
									</Suspense>
								)
							)}
						</div>
					</div>
				</div>

				<div className="sr-only" aria-live="polite" aria-atomic="true">
					{isExpanded
						? t("profile:graphsProfile.seccionDeEstadisticasAvanzadas")
						: t("profile:graphsProfile.seccionDeEstadisticasAvanzadas2")}
				</div>
			</div>
		</section>
	);
}
