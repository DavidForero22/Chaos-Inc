// src/components/profile/PlayerRow.tsx
import { Link } from "react-router-dom";
import type { GameParticipant } from "../../../types/api";
import styles from "./PlayerRow.module.css";
import { ROLE_LABELS } from "../../../data/game/roles";
import { useAuthStore } from "../../../store/auth/useAuthStore";
import { t } from "../../../i18n";

interface PlayerRowProps {
	player: GameParticipant;
}

export function PlayerRow({ player }: PlayerRowProps) {
	const authUser = useAuthStore((state) => state.user);
	const isUser = !!authUser && player.displayName === authUser;

	return (
		<div
			className={`${styles.playerRow} ${player.stats.hasWon ? styles.playerWon : ""} ${isUser ? styles.currentUserRow : ""}`}
			role="row"
		>
			<span className={styles.playerName} role="cell">
				{player.isBot ? (
					`${player.displayName} ${t("profile:playerRow.bot")}`
				) : player.isGuest ? (
					`${player.displayName} ${t("profile:playerRow.invitado")}${isUser ? t("profile:playerRow.tu") : ""}`
				) : (
					<>
						<Link
							to={`/profile/${player.userId}`}
							className={styles.profileLink}
						>
							{player.displayName}
						</Link>
						{isUser && <span className={styles.youIndicator}>{" "}{t("profile:playerRow.tu2")}</span>}
					</>
				)}
			</span>
			<span role="cell">{getRoleLabel(player.stats.role)}</span>
			<span className={styles.textCenter} role="cell">
				{player.stats.damageDealt}
			</span>
			<span className={styles.textCenter} role="cell">
				{player.stats.eliminations}
			</span>
		</div>
	);
}

function getRoleLabel(role: string): string {
	return ROLE_LABELS[role as keyof typeof ROLE_LABELS] ?? role.toUpperCase();
}
