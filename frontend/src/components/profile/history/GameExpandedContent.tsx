// src/components/profile/GameExpandedContent.tsx
import type { GameRecord, GameParticipant } from "../../../types/api";
import styles from "./GameExpandedContent.module.css";
import { PlayerRow } from "./PlayerRow";
import { t } from "../../../i18n";

interface GameExpandedContentProps {
	id: string;
	game: GameRecord;
	me: GameParticipant;
	isExpanded: boolean;
}

export function GameExpandedContent({
	id,
	game,
	me,
	isExpanded,
}: GameExpandedContentProps) {
	return (
		<div
			className={`${styles.expandableWrapper} ${isExpanded ? styles.open : ""}`}
			id={id}
		>
			<div className={styles.expandedContentInner}>
				<div className={styles.expandedContent}>
					<h2 className={styles.expandedTitle}>{t("profile:gameExpandedContent.reporteDeIncidencia", { id: game.id })}</h2>

					<div
						className={styles.myStatsBar}
						role="list"
						aria-label={t("profile:gameExpandedContent.tusEstadisticasEnEstaPartida")}
					>
						<span role="listitem">{t("profile:gameExpandedContent.dano", { damageDealt: me.stats.damageDealt })}</span>
						<span role="listitem">{t("profile:gameExpandedContent.recibido", { damageReceived: me.stats.damageReceived })}</span>
						<span role="listitem">{t("profile:gameExpandedContent.bajas", { eliminations: me.stats.eliminations })}</span>
						<span role="listitem">{t("profile:gameExpandedContent.cartas", { cardsPlayed: me.stats.cardsPlayed })}</span>
					</div>

					<h3 className={styles.playersLabel}>{t("profile:gameExpandedContent.sujetosInvolucrados")}</h3>

					<div
						className={styles.playersTable}
						role="table"
						aria-label={t("profile:gameExpandedContent.listaDeJugadoresEnEstaPartida")}
					>
						<div className={styles.playerHeader} role="row">
							<span role="columnheader">{t("profile:gameExpandedContent.identificacion")}</span>
							<span role="columnheader">{t("profile:gameExpandedContent.rol")}</span>
							<span className={styles.textCenter} role="columnheader">{t("profile:gameExpandedContent.dano2")}</span>
							<span className={styles.textCenter} role="columnheader">{t("profile:gameExpandedContent.bajas2")}</span>
						</div>
						{game.players.map((player) => (
							<PlayerRow key={player.userId} player={player} />
						))}
					</div>
				</div>
			</div>
		</div>
	);
}