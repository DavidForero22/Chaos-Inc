// src/components/lobby/RoomWidget.tsx
// Tu sala en pequeño: te acompaña por la web mientras esperas o si has salido de la mesa.

import { useNavigate } from "react-router-dom";
import type { RoomData } from "../../types/api";
import { Character } from "../character/Character";
import { MIN_PLAYERS } from "./WaitingRoom";
import styles from "./RoomWidget.module.css";

export default function RoomWidget({ room }: { room: RoomData }) {
	const navigate = useNavigate();
	const isPlaying = room.status === "in_game";
	const players = room.players ?? [];
	const missing = MIN_PLAYERS - players.length;

	const status = isPlaying
		? "Partida en curso"
		: missing > 0
			? missing === 1
				? "Falta 1 para empezar"
				: `Faltan ${missing} para empezar`
			: "Ya podéis empezar";

	return (
		<aside className={`${styles.widget} ${isPlaying ? styles.playing : ""}`} aria-label="Tu sala">
			<div className={styles.faces} aria-hidden="true">
				{players.slice(0, 4).map((player) => (
					<Character key={player.id} look={player.look} />
				))}
			</div>
			<p className={styles.text} role="status">
				<strong>{room.name}</strong>
				<span>
					{!isPlaying && `${players.length} de ${room.max_players}. `}
					{status}
				</span>
			</p>
			<button
				type="button"
				className={`ar-btn ar-btn--sm ${styles.back}`}
				onClick={() => navigate(isPlaying ? `/game/${room.room_id}` : "/rooms")}
			>
				Volver
			</button>
		</aside>
	);
}
