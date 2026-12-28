// src/components/admin/control/LiveRoomsSection.tsx
// Salas abiertas ahora mismo (se actualiza cada 10 segundos).

import { useEffect, useState } from "react";
import { FaLock, FaSync } from "react-icons/fa";
import api from "../../../api/axios";
import { apiError, useAdminResource } from "../../../hooks/admin/useAdminResource";
import { useToastStore } from "../../../store/ui/useToastStore";
import type { LiveRoom } from "../../../types/admin";
import { Skel, SkeletonRegion } from "../../ui/Skeleton/Skeleton";
import ModalLayout from "../../ui/Modals/ModalLayout";
import { useControlRoom } from "./context";
import { minutesSince } from "./format";
import { Empty, ErrorBox, SectionHead } from "./ui";
import s from "./ControlRoom.module.css";

function useNow(ms: number) {
	const [now, setNow] = useState(Date.now());
	useEffect(() => {
		const id = window.setInterval(() => setNow(Date.now()), ms);
		return () => window.clearInterval(id);
	}, [ms]);
	return now;
}

function RoomRow({ room, now, onClose }: { room: LiveRoom; now: number; onClose: (r: LiveRoom) => void }) {
	const { openDossier } = useControlRoom();
	const playing = room.status === "in_game";
	const mins = minutesSince(playing ? room.startedAt : room.createdAt, now);
	const alive = room.players.filter((p) => !p.isDead).length;

	return (
		<article className={`${s.room} ${playing ? "" : s.roomWaiting}`} aria-label={`Sala ${room.name}`}>
			<div>
				<div className={s.roomName}>
					{room.isPrivate && <FaLock aria-label="Privada" style={{ fontSize: 12, marginRight: 6 }} />}
					{room.name}
					{room.isDebug && (
						<span className={`${s.chip} ${s.info}`} style={{ marginLeft: 8 }}>
							Pruebas
						</span>
					)}
				</div>
				<div className={s.roomMeta}>
					{playing
						? `En partida · ronda ${room.round ?? 1}${room.turnOf ? ` · turno de ${room.turnOf}` : ""}${mins !== null ? ` · ${mins} min` : ""}`
						: `En espera · creada por ${room.ownerName ?? "—"}${mins !== null ? ` hace ${mins} min` : ""}`}
				</div>
			</div>

			<div className={s.actions}>
				<span className={s.seats} role="img" title={`${room.players.length} de ${room.maxPlayers} plazas`} aria-label={`${room.players.length} de ${room.maxPlayers} plazas${playing ? `, ${alive} en pie` : ""}`}>
					{Array.from({ length: room.maxPlayers }, (_, i) => {
						const p = room.players[i];
						return <i key={i} className={!p ? s.seatEmpty : p.isDead ? s.seatDead : ""} />;
					})}
				</span>
				<button type="button" className="ar-btn ar-btn--sm ar-btn--peligro" onClick={() => onClose(room)}>
					Cerrar
				</button>
			</div>

			<div style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: 6 }}>
				{room.players.map((p) =>
					p.userId && !p.isGuest ? (
						<button
							key={p.id}
							type="button"
							className={`${s.chip} ${p.isDead ? s.muted : ""}`}
							style={{ cursor: "pointer", background: "var(--ar-superficie)", textDecoration: p.isDead ? "line-through" : undefined }}
							onClick={() => openDossier(p.userId!)}
							title="Ver expediente"
						>
							{p.name}
						</button>
					) : (
						<span key={p.id} className={`${s.chip} ${s.muted}`} style={{ textDecoration: p.isDead ? "line-through" : undefined }}>
							{p.name} · {p.isBot ? "bot" : "invitado"}
						</span>
					),
				)}
			</div>
		</article>
	);
}

export default function LiveRoomsSection() {
	const { data, loading, error, reload, setData } = useAdminResource<{ data: LiveRoom[] }>("/admin/live-rooms", { pollMs: 10000 });
	const { refreshBadges } = useControlRoom();
	const showToast = useToastStore((st) => st.showToast);
	const now = useNow(15000);
	const [closing, setClosing] = useState<LiveRoom | null>(null);
	const [busy, setBusy] = useState(false);

	const rooms = data?.data ?? [];
	const inGame = rooms.filter((r) => r.status === "in_game");
	const waiting = rooms.filter((r) => r.status !== "in_game");
	const players = rooms.reduce((n, r) => n + r.players.filter((p) => !p.isBot).length, 0);

	const confirmClose = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!closing) return;
		setBusy(true);
		try {
			await api.post(`/admin/live-rooms/${closing.roomId}/close`, {}, { hideLoader: true } as any);
			setData((d) => (d ? { data: d.data.filter((r) => r.roomId !== closing.roomId) } : d));
			showToast(`Sala «${closing.name}» cerrada.`, "success");
			setClosing(null);
			refreshBadges();
		} catch (err) {
			showToast(apiError(err), "danger");
		} finally {
			setBusy(false);
		}
	};

	return (
		<>
			<SectionHead title="Salas en vivo" kicker={`${rooms.length} abiertas · ${players} personas · se actualiza cada 10 s`}>
				<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => reload()}>
					<FaSync aria-hidden="true" /> Actualizar
				</button>
			</SectionHead>

			{loading && !data ? (
				<SkeletonRegion label="Cargando salas">
					<Skel h={84} />
					<Skel h={84} />
					<Skel h={84} />
				</SkeletonRegion>
			) : error && !data ? (
				<ErrorBox message={error} onRetry={() => reload()} />
			) : rooms.length === 0 ? (
				<Empty>No hay ninguna sala abierta ahora mismo.</Empty>
			) : (
				<div className={s.stack}>
					{inGame.length > 0 && (
						<>
							<p className={s.summary}>En partida · {inGame.length}</p>
							<div className={s.rooms}>
								{inGame.map((r) => (
									<RoomRow key={r.roomId} room={r} now={now} onClose={setClosing} />
								))}
							</div>
						</>
					)}
					{waiting.length > 0 && (
						<>
							<p className={s.summary}>En espera · {waiting.length}</p>
							<div className={s.rooms}>
								{waiting.map((r) => (
									<RoomRow key={r.roomId} room={r} now={now} onClose={setClosing} />
								))}
							</div>
						</>
					)}
				</div>
			)}

			{closing && (
				<ModalLayout
					title="Cerrar sala"
					danger={closing.status === "in_game" ? "Precaución · La partida se perderá" : "Precaución"}
					subtitle={closing.name}
					onClose={() => setClosing(null)}
					onSubmit={confirmClose}
					isLoading={busy}
					submitText="Cerrar sala"
					loadingText="Cerrando…"
				>
					<p className={s.dialogText}>
						{closing.status === "in_game"
							? `La partida en curso se interrumpirá sin quedar registrada y los ${closing.players.length} jugadores volverán a la lista de salas.`
							: `Los ${closing.players.length} jugadores que esperan saldrán de la sala.`}{" "}
						Quedará apuntado en el registro.
					</p>
				</ModalLayout>
			)}
		</>
	);
}
