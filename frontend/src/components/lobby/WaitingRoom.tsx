// src/components/lobby/WaitingRoom.tsx
// La sala de espera por dentro: el equipo se sienta a la mesa según llega y el código está en la pizarra.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { FaCrown, FaPen, FaCog, FaDoorOpen, FaEllipsisH } from "react-icons/fa";
import type { RoomData } from "../../types/api";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { useRoomStore } from "../../store/room/useRoomStore";
import { useLoadingStore } from "../../store/ui/useLoadingStore";
import { Character } from "../character/Character";
import { EditCharacterButton } from "../character/EditCharacterButton";
import EditRoomModal from "../rooms/EditRoomModal";
import { MeetingRoomScene } from "./MeetingRoomScene";
import { MIN_PLAYERS } from "./minPlayers";
import styles from "./WaitingRoom.module.css";


type Player = RoomData["players"][number];
type Notice = { text: string; action?: { label: string; run: () => void } };

const errorText = (error: any, fallback: string): string =>
	error?.response?.data?.error || error?.response?.data?.message || fallback;

/** El servidor manda a los jugadores sin orden fijo: cada uno conserva la silla en la que se sentó. */
function useSeats(players: Player[]) {
	const order = useRef<string[]>([]);
	const first = useRef<Set<string> | null>(null);
	const ids = players.map((player) => String(player.id));

	first.current ??= new Set(ids);
	order.current = [
		...order.current.filter((id) => ids.includes(id)),
		...ids.filter((id) => !order.current.includes(id)),
	];

	return order.current.map((id) => ({
		player: players[ids.indexOf(id)],
		justArrived: !first.current!.has(id),
	}));
}

export default function WaitingRoom({ room }: { room: RoomData }) {
	const myId = String(useAuthStore((state) => state.id));
	const { startGame, kickPlayer, leaveRoom } = useRoomStore.getState();
	const { startLoading, stopLoading } = useLoadingStore.getState();
	const navigate = useNavigate();

	const seats = useSeats(room.players ?? []);
	const [notice, setNotice] = useState<Notice | null>(null);
	const [copied, setCopied] = useState(false);
	const [showSettings, setShowSettings] = useState(false);
	const noticeRef = useRef<HTMLDivElement>(null);

	const ownerId = String(room.owner_id);
	const isOwner = ownerId === myId;
	const freeSeats = Math.max(0, room.max_players - seats.length);
	const missing = Math.max(0, MIN_PLAYERS - seats.length);

	useEffect(() => {
		if (notice) noticeRef.current?.scrollIntoView({ block: "nearest" });
	}, [notice]);

	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => setCopied(false), 2000);
		return () => clearTimeout(timer);
	}, [copied]);

	// Si el líder se va, el mando pasa a otra persona: hay que contarlo
	const previousOwner = useRef(ownerId);
	useEffect(() => {
		if (previousOwner.current === ownerId) return;
		previousOwner.current = ownerId;
		setNotice({
			text: isOwner ? "Ahora lideras tú la sala." : `Ahora lidera la sala ${room.owner_name}.`,
		});
	}, [ownerId, isOwner, room.owner_name]);

	/** Pantalla de carga mientras dura, y si falla se cuenta aquí en vez de quedarse colgada */
	const run = async (loading: string, action: () => Promise<void>, fallback: string) => {
		setNotice(null);
		startLoading(loading);
		try {
			await action();
		} catch (error) {
			setNotice({ text: errorText(error, fallback) });
		} finally {
			stopLoading();
		}
	};

	const link = `${window.location.origin}/rooms/${room.room_id}`;

	const copyLink = async () => {
		try {
			await navigator.clipboard.writeText(link);
			setCopied(true);
		} catch {
			setNotice({ text: `Copia este enlace: ${link}` });
		}
	};

	const start = () =>
		run("Empezando la partida...", startGame, "No hemos podido empezar la partida.");

	const leave = () =>
		run(
			"Saliendo...",
			async () => {
				await leaveRoom();
				navigate("/rooms");
			},
			"No hemos podido sacarte de la sala.",
		);

	const askLeave = () => {
		if (!isOwner) return leave();
		setNotice({
			text:
				seats.length === 1
					? "Solo quedas tú: si sales, la sala se cierra."
					: "Si sales, otro jugador al azar liderará la sala.",
			action: { label: "Salir", run: leave },
		});
	};

	const askKick = (player: Player) =>
		setNotice({
			text: `¿Expulsar a ${player.name}? Podrá volver a entrar.`,
			action: {
				label: "Expulsar",
				run: () =>
					run(
						"Expulsando jugador...",
						() => kickPlayer(String(player.id)),
						`No hemos podido expulsar a ${player.name}.`,
					),
			},
		});

	const renderSeat = ({ player, justArrived }: { player: Player; justArrived: boolean }) => {
		const isMe = String(player.id) === myId;
		const canKick = isOwner && !isMe;
		const content: ReactNode = (
			<>
				<Character
					look={player.look}
					view="window"
					className={`${styles.person} ${justArrived ? styles.arrives : ""}`}
				/>
				<span className={styles.table}>
					<span className={styles.card}>
						<span className={styles.name}>{player.name}</span>
						<span className={styles.role}>
							{String(player.id) === ownerId ? (
								<>
									<FaCrown aria-hidden="true" /> Líder
								</>
							) : (
								`Nivel ${player.level || 1}`
							)}
						</span>
						{isMe && (
							<span className={styles.edit}>
								<FaPen size={11} aria-hidden="true" /> Editar
							</span>
						)}
						{canKick && (
							<span className={styles.more}>
								<FaEllipsisH aria-hidden="true" />
							</span>
						)}
					</span>
				</span>
			</>
		);

		return (
			<li key={player.id}>
				{isMe ? (
					<EditCharacterButton label="Editar tu personaje" className={styles.seat}>
						{content}
					</EditCharacterButton>
				) : canKick ? (
					<button
						type="button"
						className={styles.seat}
						aria-label={`${player.name}: expulsar`}
						onClick={() => askKick(player)}
					>
						{content}
					</button>
				) : (
					<div className={styles.seat}>{content}</div>
				)}
			</li>
		);
	};

	const status =
		missing > 0
			? `${missing === 1 ? "Falta 1 jugador" : `Faltan ${missing} jugadores`} para empezar. Pasa el enlace.`
			: !isOwner
				? `${room.owner_name} empieza cuando quiera`
				: freeSeats === 0
					? "Estáis todos"
					: `Podéis empezar. ${freeSeats === 1 ? "Queda 1 sitio" : `Quedan ${freeSeats} sitios`}`;

	const canStart = isOwner && missing === 0;

	return (
		<div className="pb-6">
			<div className={styles.room}>
				<MeetingRoomScene className={styles.scene} />

				<header className={styles.header}>
					<div className={styles.sign}>
						<h1>{room.name}</h1>
						<p>
							{room.max_players} plazas, {room.turn_timeout || 80} s por turno
							{room.is_private && ", con clave"}
							{room.is_debug && ", pruebas"}
						</p>
					</div>

					<div className={styles.board}>
						<p className={styles.code}>
							<span className="sr-only">Código de la sala: </span>
							{room.room_id}
						</p>
						{/* Es lo que toca hacer hasta que sois bastantes; después manda «Empezar» */}
						<button
							type="button"
							className={`ar-btn ar-btn--sm ${missing > 0 ? "" : "ar-btn--sec"}`}
							onClick={copyLink}
						>
							{copied ? "Enlace copiado" : "Copiar enlace"}
						</button>
					</div>

					{isOwner && (
						<button
							type="button"
							className={`${styles.tool} ${styles.settings}`}
							onClick={() => setShowSettings(true)}
						>
							<FaCog aria-hidden="true" /> <span>Editar<span className={styles.extra}> sala</span></span>
						</button>
					)}
				</header>

				<ul
					className={styles.seats}
					style={
						{
							"--plazas": room.max_players,
							"--plazas-movil": room.max_players === 4 ? 2 : 3,
						} as CSSProperties
					}
					data-uneven={room.max_players === 5 || undefined}
					aria-label={`Jugadores: ${seats.length} de ${room.max_players}`}
				>
					{seats.map(renderSeat)}
					{Array.from({ length: freeSeats }, (_, i) => (
						<li key={`free-${i}`}>
							<div className={styles.seat}>
								<svg className={styles.chair} viewBox="0 0 100 100" aria-hidden="true">
									<path d="M20 100V34Q20 16 38 16H62Q80 16 80 34V100M20 62H80" />
								</svg>
								<span className={styles.table}>
									<span className={`${styles.card} ${styles.free}`}>Libre</span>
								</span>
							</div>
						</li>
					))}
				</ul>

				<footer className={styles.footer}>
					<div ref={noticeRef} className={styles.noticeSlot} role="status">
						{notice && (
							<div className={styles.notice}>
								<p>{notice.text}</p>
								{notice.action && (
									<button type="button" className="ar-btn ar-btn--sm ar-btn--peligro" onClick={notice.action.run}>
										{notice.action.label}
									</button>
								)}
								<button
									type="button"
									className={styles.close}
									aria-label="Cerrar aviso"
									onClick={() => setNotice(null)}
								>
									×
								</button>
							</div>
						)}
					</div>

					<button type="button" className={`${styles.tool} ${styles.leave}`} onClick={askLeave}>
						<FaDoorOpen aria-hidden="true" /> Salir
					</button>
					<p id="waiting-status" className={styles.status} role="status">
						{status}
					</p>
					{isOwner && (
						<button
							type="button"
							className={`ar-btn ${styles.start}`}
							onClick={start}
							disabled={!canStart}
							aria-describedby="waiting-status"
						>
							Empezar
						</button>
					)}
				</footer>
			</div>

			{showSettings && <EditRoomModal room={room} onClose={() => setShowSettings(false)} />}
		</div>
	);
}
