// src/components/profile/GameHistoryRow.tsx
import type { GameRecord } from "../../../types/api";
import styles from "./GameHistoryRow.module.css";
import { ROLE_LABELS } from "../../../data/game/roles";
import { GameExpandedContent } from "./GameExpandedContent";
import { t } from "../../../i18n";
import { formatDate } from "../../../i18n/format.ts";

interface GameHistoryRowProps {
	game: GameRecord;
	user: string | null | undefined;
	isExpanded: boolean;
	onToggle: (gameId: number | string) => void;
}

export function GameHistoryRow({
	game,
	user,
	isExpanded,
	onToggle,
}: GameHistoryRowProps) {
	const me = game.players.find((p) => p.displayName === user);
	if (!me) return null;

	const won = me.stats.hasWon;
	const gameDate = formatDate(game.playedAt);
	const detailsId = `partida-${game.id}`;

	return (
		<li className={styles.gameRecord}>
			<button
				type="button"
				className={`${styles.gameRow} ${won ? styles.gameRowWin : styles.gameRowLoss}`}
				aria-expanded={isExpanded}
				aria-controls={detailsId}
				onClick={() => onToggle(game.id)}
			>
				<span className={styles.gameDate}>{gameDate}</span>
				<span className={won ? styles.resultWin : styles.resultLoss}>
					{won ? t("profile:gameHistoryRow.victoria") : t("profile:gameHistoryRow.derrota")}
				</span>
				<span className={styles.gameRole}>{getRoleLabel(me.stats.role)}</span>
				<span className={`${styles.gameMeta} ${styles.textRight}`}>
					{game.totalRounds}
					<span className="sr-only">{" "}{t("profile:gameHistoryRow.rondas")}</span>
				</span>
				<span className={`${styles.expandIcon} ${styles.textRight}`} aria-hidden="true">
					{isExpanded ? "[-]" : "[+]"}
				</span>
			</button>

			<GameExpandedContent id={detailsId} game={game} me={me} isExpanded={isExpanded} />
		</li>
	);
}

function getRoleLabel(role: string): string {
	return ROLE_LABELS[role as keyof typeof ROLE_LABELS] ?? role.toUpperCase();
}
