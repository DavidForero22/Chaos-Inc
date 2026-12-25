// src/components/lobby/RoomWidget.tsx
// Tu sala en pequeño: te acompaña por la web mientras esperas o si has salido de la mesa.

import { useNavigate } from "react-router-dom";
import type { RoomData } from "../../types/api";
import { Character } from "../character/Character";
import { MIN_PLAYERS } from "./minPlayers";
import styles from "./RoomWidget.module.css";
import { t } from "../../i18n";

export default function RoomWidget({ room }: { room: RoomData }) {
	const navigate = useNavigate();
	const isPlaying = room.status === "in_game";
	const players = room.players ?? [];
	const missing = MIN_PLAYERS - players.length;

	const status = isPlaying
		? t("rooms:roomWidget.partidaEnCurso")
		: missing > 0
			? missing === 1
				? t("rooms:roomWidget.falta1ParaEmpezar")
				: t("rooms:roomWidget.faltanParaEmpezar", { missing })
			: t("rooms:roomWidget.yaPodeisEmpezar");

	return (
		<aside className={`${styles.widget} ${isPlaying ? styles.playing : ""}`} aria-label={t("rooms:roomWidget.tuSala")}>
			<div className={styles.faces} aria-hidden="true">
				{players.slice(0, 4).map((player) => (
					<Character key={player.id} look={player.look} />
				))}
			</div>
			<p className={styles.text} role="status">
				<strong>{room.name}</strong>
				<span>
					{!isPlaying && t("rooms:roomWidget.de", { count: players.length, max_players: room.max_players })}
					{status}
				</span>
			</p>
			<button
				type="button"
				className={`ar-btn ar-btn--sm ${styles.back}`}
				onClick={() => navigate(isPlaying ? `/game/${room.room_id}` : "/rooms")}
			>{t("rooms:roomWidget.volver")}</button>
		</aside>
	);
}
