// src/components/rooms/RoomList.tsx
// El pasillo: cada sala es una ventana. Con luz se puede entrar; con la persiana bajada, están jugando.

import type { RoomData } from "../../types/api";
import { isRoomFull, isRoomJoinable } from "../../hooks/lobby/useLobby";
import { Character } from "../character/Character";
import { RoomsSkeleton } from "./RoomsSkeleton";
import styles from "./RoomList.module.css";
import { t } from "../../i18n";

interface RoomListProps {
	rooms: RoomData[];
	activeRoomId: string | null;
	/** Sala en la que se está entrando */
	enteringId?: string | null;
	isLoading?: boolean;
	onEnter: (room: RoomData) => void;
	onReturn: (room: RoomData) => void;
}

function roomState(room: RoomData, isMine: boolean) {
	if (isMine) return t("rooms:roomList.estasAqui");
	if (room.status !== "waiting") return t("rooms:roomList.enPartida");
	if (isRoomFull(room)) return t("rooms:roomList.completa");
	const seats = room.max_players - (room.players?.length ?? 0);
	return seats > 0 ? t("rooms:roomList.quedanSitios", { count: seats }) : t("rooms:roomList.unBotTeCedeElSitio");
}

const Chair = () => (
	<svg className={styles.chair} viewBox="0 0 100 100" aria-hidden="true">
		<path d="M20 100V34Q20 16 38 16H62Q80 16 80 34V100M20 62H80" />
	</svg>
);

const Lock = () => (
	<svg width="13" height="15" viewBox="0 0 15 17" aria-hidden="true">
		<path d="M3.5 8V5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
		<rect x="1" y="7" width="13" height="9" rx="1.5" fill="currentColor" />
	</svg>
);

export default function RoomList({
	rooms,
	activeRoomId,
	enteringId,
	isLoading,
	onEnter,
	onReturn,
}: RoomListProps) {
	if (isLoading) return <RoomsSkeleton />;

	return (
		<ul className={styles.corridor}>
			{rooms.map((room) => {
				const isMine = room.room_id === activeRoomId;
				const canEnter = isRoomJoinable(room);
				const isPlaying = room.status !== "waiting";
				// Quien abrió la sala va primero
				const players = [...(room.players ?? [])].sort(
					(a, b) =>
						Number(String(b.id) === room.owner_id) -
						Number(String(a.id) === room.owner_id),
				);
				const freeSeats = isPlaying
					? 0
					: Math.max(0, room.max_players - players.length);

				return (
					<li
						key={room.room_id}
						className={`${styles.room} ${isMine ? styles.mine : ""} ${
							isMine || canEnter ? styles.enterable : ""
						}`}
					>
						<div
							className={`${styles.window} ${isPlaying ? styles.closed : ""}`}
							aria-hidden="true"
						>
							{players.map((player) => (
								<Character
									key={player.id}
									look={player.look}
									view="window"
									className={styles.person}
								/>
							))}
							{Array.from({ length: freeSeats }, (_, i) => (
								<Chair key={i} />
							))}
						</div>

						<div className={styles.info}>
							<h2 className={styles.name}>{room.name}</h2>
							<p className={styles.players}>
								<span className="sr-only">{t("rooms:roomList.jugadores")}{" "}</span>
								{players.map((player) => (player.is_bot ? t("rooms:roomList.nombreDeBot", { name: player.name }) : player.name)).join(", ")}
							</p>
							<p className={styles.facts}>
								<strong>{roomState(room, isMine)}</strong>
								{room.is_private && (
									<strong>
										<Lock />{" "}{t("rooms:roomList.conClave")}</strong>
								)}
								{room.is_debug && <strong>{t("rooms:roomList.pruebas")}</strong>}
								<span>{t("rooms:roomList.sPorTurno", { turn_timeout: room.turn_timeout })}</span>
							</p>
							{(isMine || canEnter) && (
								<button
									type="button"
									className={`ar-btn ${styles.enter}`}
									disabled={!!enteringId}
									onClick={() => (isMine ? onReturn(room) : onEnter(room))}
								>
									{enteringId === room.room_id ? t("rooms:roomList.entrando") : isMine ? t("rooms:roomList.volver") : t("rooms:roomList.entrar")}
									<span className="sr-only">{" "}{t("rooms:roomList.a", { name: room.name })}</span>
								</button>
							)}
						</div>
					</li>
				);
			})}
		</ul>
	);
}
