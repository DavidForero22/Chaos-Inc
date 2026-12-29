// src/components/lobby/WaitingRoom.tsx
// La sala de espera por dentro: el equipo se sienta a la mesa según llega y el código está en la pizarra.

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { FaCrown, FaPen, FaCog, FaDoorOpen, FaEllipsisH, FaPlus, FaTimes } from "react-icons/fa";
import { useRoomInvites } from "../../hooks/room/useRoomInvites";
import type { RoomData } from "../../types/api";
import type { PendingInvite } from "../../types/inbox";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { useRoomStore } from "../../store/room/useRoomStore";
import { Character } from "../character/Character";
import { EditCharacterButton } from "../character/EditCharacterButton";
import EditRoomModal from "../rooms/EditRoomModal";
import { InviteFriendsDialog } from "./InviteFriendsDialog";
import { MeetingRoomScene } from "./MeetingRoomScene";
import { MIN_PLAYERS } from "./minPlayers";
import styles from "./WaitingRoom.module.css";
import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";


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
	const isGuest = useAuthStore((state) => state.isGuest);
	const { startGame, kickPlayer, leaveRoom, addBot, removeBot } = useRoomStore.getState();
	const navigate = useNavigate();

	const seats = useSeats(room.players ?? []);
	const [notice, setNotice] = useState<Notice | null>(null);
	const [copied, setCopied] = useState(false);
	const [showSettings, setShowSettings] = useState(false);
	const [isSeating, setIsSeating] = useState(false);
	/** Lo que se está haciendo («Saliendo...»), o null */
	const [working, setWorking] = useState<string | null>(null);
	const [showInvite, setShowInvite] = useState(false);
	const { pending, invite, withdraw } = useRoomInvites(room);
	const noticeRef = useRef<HTMLDivElement>(null);

	const ownerId = String(room.owner_id);
	const isOwner = ownerId === myId;
	const freeSeats = Math.max(0, room.max_players - seats.length);
	const missing = Math.max(0, MIN_PLAYERS - seats.length);
	const people = seats.filter(({ player }) => !player.is_bot).length;
	const hasBots = people < seats.length;
	// Los invitados no tienen amigos a los que llamar: les queda el enlace
	const canInvite = !isGuest && (isOwner || room.can_invite);
	const canWithdraw = ({ from_id }: PendingInvite) => isOwner || from_id === myId;
	// Cada invitación guarda una silla, pero siempre queda una con sus botones
	const heldSeats = pending.slice(0, isOwner || canInvite ? Math.max(0, freeSeats - 1) : freeSeats);
	const waitingFor = pending.slice(heldSeats.length);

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
			text: isOwner ? t("rooms:waitingRoom.ahoraLiderasTuLaSala") : t("rooms:waitingRoom.ahoraLideraLaSala", { owner_name: room.owner_name }),
		});
	}, [ownerId, isOwner, room.owner_name]);

	/** Mientras dura se cuenta en el estado de la sala; si falla, en el aviso */
	const run = async (loading: string, action: () => Promise<void>, fallback: string) => {
		if (working) return;
		setNotice(null);
		setWorking(loading);
		try {
			await action();
		} catch (error) {
			setNotice({ text: errorText(error, fallback) });
		} finally {
			setWorking(null);
		}
	};

	/** Sentar o quitar un bot es un momento: no se cuenta */
	const seat = async (action: () => Promise<void>, fallback: string) => {
		if (isSeating) return;
		setNotice(null);
		setIsSeating(true);
		try {
			await action();
		} catch (error) {
			setNotice({ text: errorText(error, fallback) });
		} finally {
			setIsSeating(false);
		}
	};

	const link = `${window.location.origin}/rooms/${room.room_id}`;

	const copyLink = async () => {
		try {
			await navigator.clipboard.writeText(link);
			setCopied(true);
		} catch {
			setNotice({ text: t("rooms:waitingRoom.copiaEsteEnlace", { link }) });
		}
	};

	const shareLink = async () => {
		if (!navigator.share) return copyLink();
		try {
			await navigator.share({ title: room.name, url: link });
		} catch (error: any) {
			// Cerrar el menú de compartir también llega aquí
			if (error?.name !== "AbortError") await copyLink();
		}
	};

	const start = () =>
		run(t("rooms:waitingRoom.empezandoLaPartida"), startGame, t("rooms:waitingRoom.noHemosPodidoEmpezarLaPartida"));

	const leave = () =>
		run(
			t("rooms:waitingRoom.saliendo"),
			async () => {
				await leaveRoom();
				navigate("/rooms");
			},
			t("rooms:waitingRoom.noHemosPodidoSacarteDeLa"),
		);

	const askLeave = () => {
		if (!isOwner) return leave();
		setNotice({
			text:
				people === 1
					? t("rooms:waitingRoom.soloQuedasTuSiSalesLa")
					: t("rooms:waitingRoom.siSalesOtroJugadorAlAzar"),
			action: { label: t("rooms:waitingRoom.salir"), run: leave },
		});
	};

	const askKick = (player: Player) =>
		setNotice({
			text: t("rooms:waitingRoom.expulsarAPodraVolverAEntrar", { name: player.name }),
			action: {
				label: t("rooms:waitingRoom.expulsar"),
				run: () =>
					run(
						t("rooms:waitingRoom.expulsandoJugador"),
						() => kickPlayer(String(player.id)),
						t("rooms:waitingRoom.noHemosPodidoExpulsarA", { name: player.name }),
					),
			},
		});

	const renderSeat = ({ player, justArrived }: { player: Player; justArrived: boolean }) => {
		const isMe = String(player.id) === myId;
		const canKick = isOwner && !isMe && !player.is_bot;
		const canUnseat = isOwner && player.is_bot;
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
									<FaCrown aria-hidden="true" />{" "}{t("rooms:waitingRoom.lider")}</>
							) : player.is_bot ? (
								t("rooms:waitingRoom.bot")
							) : (
								t("rooms:waitingRoom.nivel", { level: player.level || 1 })
							)}
						</span>
						{isMe && (
							<span className={styles.edit}>
								<FaPen size={11} aria-hidden="true" />{" "}{t("rooms:waitingRoom.editar")}</span>
						)}
						{canUnseat && (
							<span className={styles.edit}>
								<FaTimes size={12} aria-hidden="true" />{" "}{t("rooms:waitingRoom.quitar")}</span>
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
					<EditCharacterButton label={t("rooms:waitingRoom.editarTuPersonaje")} className={styles.seat}>
						{content}
					</EditCharacterButton>
				) : canUnseat ? (
					<button
						type="button"
						className={styles.seat}
						aria-label={t("rooms:waitingRoom.quitarBot", { name: player.name })}
						onClick={() => seat(() => removeBot(String(player.id)), t("rooms:waitingRoom.noHemosPodidoQuitarBot"))}
					>
						{content}
					</button>
				) : canKick ? (
					<button
						type="button"
						className={styles.seat}
						aria-label={t("rooms:waitingRoom.expulsarA", { name: player.name })}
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
			? t(isOwner ? "rooms:waitingRoom.faltanLider" : "rooms:waitingRoom.faltan", { count: missing })
			: !isOwner
				? t("rooms:waitingRoom.empiezaCuandoQuiera", { owner_name: room.owner_name })
				: freeSeats === 0
					? t("rooms:waitingRoom.estaisTodos")
					: t("rooms:waitingRoom.podeisEmpezar", { count: freeSeats });

	const chair = (
		<svg className={styles.chair} viewBox="0 0 100 100" aria-hidden="true">
			<path d="M20 100V34Q20 16 38 16H62Q80 16 80 34V100M20 62H80" />
		</svg>
	);

	const renderHeldSeat = (held: PendingInvite) => (
		<li key={`invite-${held.id}`}>
			<div className={styles.seat}>
				{chair}
				<div className={styles.table}>
					<div className={`${styles.card} ${styles.held}`}>
						<span className={styles.name}>{held.name}</span>
						<span className={styles.waiting}>{t("rooms:waitingRoom.invitacionEnviada")}</span>
						{canWithdraw(held) && (
							<button
								type="button"
								className={styles.action}
								aria-label={t("rooms:waitingRoom.retirarInvitacionDe", { name: held.name })}
								onClick={() => seat(() => withdraw(held.id), t("rooms:waitingRoom.noHemosPodidoRetirarla"))}
							>
								<FaTimes size={12} aria-hidden="true" />{t("rooms:waitingRoom.retirar")}
							</button>
						)}
					</div>
				</div>
			</div>
		</li>
	);

	const renderFreeSeat = (isLast: boolean) => (
		<div className={styles.seat}>
			{chair}
			<div className={styles.table}>
				<div className={`${styles.card} ${styles.free}`}>
					{t("rooms:waitingRoom.libre")}
					{isLast && waitingFor.length > 0 && (
						<span className={styles.waiting}>
							{waitingFor.length === 1
								? t("rooms:waitingRoom.esperandoA", { name: waitingFor[0].name })
								: t("rooms:waitingRoom.esperandoAVarios", { count: waitingFor.length })}
						</span>
					)}
					{(canInvite || isOwner) && (
						<div className={styles.actions}>
							{canInvite && (
								<button
									type="button"
									className={`${styles.action} ${styles.invite}`}
									aria-label={t("rooms:waitingRoom.invitarAUnAmigo")}
									aria-haspopup="dialog"
									onClick={() => setShowInvite(true)}
								>{t("rooms:waitingRoom.invitar")}</button>
							)}
							{isOwner && (
								<button
									type="button"
									className={styles.action}
									aria-label={t("rooms:waitingRoom.sentarBot")}
									onClick={() => seat(addBot, t("rooms:waitingRoom.noHemosPodidoSentarBot"))}
								>
									<FaPlus size={11} aria-hidden="true" />{t("rooms:waitingRoom.bot")}
								</button>
							)}
						</div>
					)}
				</div>
			</div>
		</div>
	);

	const canStart = isOwner && missing === 0;
	const closeInvite = useCallback(() => setShowInvite(false), []);

	return (
		<div className="pb-6">
			<div className={styles.room}>
				<MeetingRoomScene className={styles.scene} />

				<header className={styles.header}>
					<div className={styles.sign}>
						<h1>{room.name}</h1>
						<p>{t("rooms:waitingRoom.plazasSPorTurno", { max_players: room.max_players, turn_timeout: room.turn_timeout || 80 })}{room.is_private && t("rooms:waitingRoom.conClave")}
							{room.is_debug && t("rooms:waitingRoom.pruebas")}
						</p>
					</div>

					<div className={styles.board}>
						<p className={styles.code}>
							<span className="sr-only">{t("rooms:waitingRoom.codigoDeLaSala")}{" "}</span>
							{room.room_id}
						</p>
						{/* Es lo que toca hacer hasta que sois bastantes; después manda «Empezar» */}
						<button
							type="button"
							className={`ar-btn ar-btn--sm ${missing > 0 ? "" : "ar-btn--sec"}`}
							onClick={copyLink}
						>
							{copied ? t("rooms:waitingRoom.enlaceCopiado") : t("rooms:waitingRoom.copiarEnlace")}
						</button>
					</div>

					{isOwner && (
						<button
							type="button"
							className={`${styles.tool} ${styles.settings}`}
							onClick={() => setShowSettings(true)}
						>
							<FaCog aria-hidden="true" /> <span><RichText text="rooms:waitingRoom.editarSala" parts={[<span className={styles.extra} />]} /></span>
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
					aria-label={t("rooms:waitingRoom.jugadoresDe", { count: seats.length, max_players: room.max_players })}
				>
					{seats.map(renderSeat)}
					{heldSeats.map(renderHeldSeat)}
					{Array.from({ length: freeSeats - heldSeats.length }, (_, i) => (
						<li key={`free-${i}`}>{renderFreeSeat(i === 0)}</li>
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
									aria-label={t("rooms:waitingRoom.cerrarAviso")}
									onClick={() => setNotice(null)}
								>
									×
								</button>
							</div>
						)}
					</div>

					<button type="button" className={`${styles.tool} ${styles.leave}`} onClick={askLeave} disabled={!!working}>
						<FaDoorOpen aria-hidden="true" />{" "}{t("rooms:waitingRoom.salir")}</button>
					<p id="waiting-status" className={styles.status} role="status">
						{working ?? status}
						{hasBots && room.xp_share < 100 && (
							<span className={styles.share}>
								{t("rooms:waitingRoom.experienciaSegunPersonas", { count: people, share: room.xp_share })}
							</span>
						)}
						{!isOwner && !isGuest && !room.can_invite && freeSeats > 0 && (
							<span className={styles.share}>{t("rooms:waitingRoom.soloInvita", { owner_name: room.owner_name })}</span>
						)}
					</p>
					{isOwner && (
						<button
							type="button"
							className={`ar-btn ${styles.start}`}
							onClick={start}
							disabled={!canStart || !!working}
							aria-describedby="waiting-status"
						>{t("rooms:waitingRoom.empezar")}</button>
					)}
				</footer>
			</div>

			{showInvite && canInvite && freeSeats > 0 && (
				<InviteFriendsDialog
					roomId={room.room_id}
					pending={pending}
					canWithdraw={canWithdraw}
					onInvite={invite}
					onWithdraw={withdraw}
					onShareLink={shareLink}
					isLinkCopied={copied}
					onClose={closeInvite}
				/>
			)}

			{showSettings && <EditRoomModal room={room} onClose={() => setShowSettings(false)} />}
		</div>
	);
}
