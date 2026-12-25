// src/components/admin/control/DossierPanel.tsx
// Expediente de un usuario: datos, estadísticas, denuncias, historial y acciones.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { FaBan, FaEye, FaIdBadge, FaKey, FaPen, FaTimes, FaTrashAlt, FaUnlock } from "react-icons/fa";
import api from "../../../api/axios";
import { useAdminResource } from "../../../hooks/admin/useAdminResource";
import { lockScroll } from "../../../hooks/ui/scrollLock";
import { useAuthStore } from "../../../store/auth/useAuthStore";
import { useAdminUsersStore } from "../../../store/admin/useAdminUsersStore";
import { useToastStore } from "../../../store/ui/useToastStore";
import type { Dossier, RoleKey } from "../../../types/admin";
import { Skel, SkeletonRegion } from "../../ui/Skeleton/Skeleton";
import { useDialogFocus } from "../../../hooks/ui/useDialogFocus";
import EditUserModal from "../users/EditUserModal";
import { useControlRoom } from "./context";
import { ConfirmDialog, RenameDialog, SuspendDialog, TempPasswordDialog } from "./dialogs";
import { WINNER_COLORS, WINNER_FILLS, WINNER_LABELS, actionLabel, formatDate, formatDateTime, timeAgo } from "./format";
import { Avatar, ErrorBox } from "./ui";
import s from "./ControlRoom.module.css";

const PROVIDER_LABELS: Record<string, string> = { google: "Google", discord: "Discord" };
const ROLE_LETTER: Record<RoleKey, string> = { boss: "J", secretary: "S", union: "U", intern: "B" };

type Dialog = "edit" | "suspend" | "unsuspend" | "rename" | "delete" | "temp-confirm" | "temp" | null;

/** Acción del expediente: qué hace y una línea que lo explica. Con `to`, es un enlace */
function ActionRow({ icon, title, note, onClick, to }: { icon: ReactNode; title: string; note: string; onClick?: () => void; to?: string }) {
	const content = (
		<>
			<span className={s.actionIcon} aria-hidden="true">
				{icon}
			</span>
			<span>
				<b>{title}</b>
				<small>{note}</small>
			</span>
		</>
	);
	return to ? (
		<Link to={to} className={s.actionRow} onClick={onClick}>
			{content}
		</Link>
	) : (
		<button type="button" className={s.actionRow} onClick={onClick}>
			{content}
		</button>
	);
}

export default function DossierPanel({ userId, onClose }: { userId: number; onClose: () => void }) {
	const { data, loading, error, reload } = useAdminResource<Dossier>(`/admin/users/${userId}/dossier`);
	const { refreshBadges, changed } = useControlRoom();
	const myId = useAuthStore((st) => st.id);
	const invalidate = useAdminUsersStore((st) => st.invalidateCache);
	const showToast = useToastStore((st) => st.showToast);
	const [dialog, setDialog] = useState<Dialog>(null);
	const [tempPassword, setTempPassword] = useState<string | null>(null);
	const closeRef = useRef<HTMLButtonElement>(null);
	const drawerRef = useRef<HTMLElement>(null);
	useDialogFocus(drawerRef);

	// Foco al abrir, Escape para cerrar (si no hay un diálogo encima) y bloqueo del scroll de fondo
	useEffect(() => {
		closeRef.current?.focus();
		return lockScroll();
	}, []);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape" && dialog === null) onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [dialog, onClose]);

	const done = () => {
		setDialog(null);
		invalidate();
		refreshBadges();
		changed();
		reload(true);
	};

	const isMe = data != null && String(data.id) === String(myId);
	const canModerate = data && data.role !== "admin";

	// Si falla, el error se ve en el propio diálogo de confirmación
	const generateTemp = async () => {
		const res = await api.post(`/users/${userId}/temp-password`, {}, { hideLoader: true } as any);
		setTempPassword(res.data.temp_password);
		setDialog("temp");
		reload(true);
	};

	return (
		<>
			<div className={s.drawerBackdrop} onClick={onClose} aria-hidden="true" />
			<aside ref={drawerRef} tabIndex={-1} className={s.drawer} role="dialog" aria-modal="true" aria-labelledby="dossier-title">
				<header className={s.drawerHead}>
					{data ? <Avatar name={data.username} look={data.look} size={56} /> : <Skel w={56} h={56} />}
					<div style={{ flex: 1, minWidth: 0 }}>
						<div className={s.kpiLabel}>Expediente nº {userId}</div>
						<h2 id="dossier-title" className={s.drawerName}>
							{data?.username ?? "Cargando…"}
						</h2>
						{data && (
							<div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
								{data.suspension ? (
									<span className={`${s.stamp} ${s.bad}`}>Suspendido</span>
								) : (
									<span className={`${s.chip} ${s.ok}`}>Activo</span>
								)}
								{data.role === "admin" && <span className={`${s.chip} ${s.info}`}>Administración</span>}
								{data.isGuest && <span className={`${s.chip} ${s.muted}`}>Invitado</span>}
								{isMe && <span className={`${s.chip} ${s.muted}`}>Eres tú</span>}
							</div>
						)}
					</div>
					<button ref={closeRef} type="button" className={s.iconBtn} onClick={onClose} aria-label="Cerrar expediente">
						<FaTimes aria-hidden="true" />
					</button>
				</header>

				<div className={s.drawerBody}>
					{loading && !data ? (
						<SkeletonRegion label="Cargando expediente">
							<Skel h={120} />
							<Skel h={90} />
							<Skel h={160} />
						</SkeletonRegion>
					) : error && !data ? (
						<ErrorBox message={error} onRetry={() => reload()} />
					) : data ? (
						<>
							{data.suspension && (
								<div className={s.suspendBox} role="status">
									<b>
										Suspendido {data.suspension.until ? `hasta el ${formatDateTime(data.suspension.until)}` : "de forma indefinida"}
									</b>
									<br />
									Motivo: {data.suspension.reason ?? "—"} · desde el {formatDate(data.suspension.since)}
								</div>
							)}

							<div className={s.facts}>
								<div className={s.fact}>
									<b>{data.stats.games}</b>
									<span>Partidas</span>
								</div>
								<div className={s.fact}>
									<b>{data.stats.winRate} %</b>
									<span>{data.stats.wins} victorias</span>
								</div>
								<div className={s.fact}>
									<b>Nv. {data.level}</b>
									<span>{data.totalXp} XP</span>
								</div>
								<div className={s.fact}>
									<b>{data.stats.damage}</b>
									<span>Daño hecho</span>
								</div>
								<div className={s.fact}>
									<b>{data.stats.eliminations}</b>
									<span>Eliminaciones</span>
								</div>
								<div className={s.fact}>
									<b style={{ color: data.stats.favouriteRole ? WINNER_COLORS[data.stats.favouriteRole] : undefined }}>
										{data.stats.favouriteRole ? WINNER_LABELS[data.stats.favouriteRole] : "—"}
									</b>
									<span>Rol más jugado</span>
								</div>
							</div>

							<section>
								<h3 className={s.subTitle}>Ficha</h3>
								<dl className={s.dl}>
									<dt>Correo</dt>
									<dd>{data.email ?? "—"}</dd>
									<dt>Alta</dt>
									<dd>{formatDate(data.joinedAt)}</dd>
									<dt>Última vez</dt>
									<dd>{timeAgo(data.lastSeenAt)}</dd>
									<dt>Última partida</dt>
									<dd>{timeAgo(data.stats.lastGameAt)}</dd>
									<dt>Acceso</dt>
									<dd>
										{[data.hasPassword ? "Contraseña" : null, ...data.providers.map((p) => PROVIDER_LABELS[p] ?? p)].filter(Boolean).join(" · ") || "—"}
									</dd>
									<dt>Social</dt>
									<dd>
										{data.stats.friends} amigos · {data.stats.achievements} logros
									</dd>
									<dt>Denuncias</dt>
									<dd>
										<span className={data.reports.pending ? s.bad : undefined} style={{ fontWeight: data.reports.pending ? 700 : 400 }}>
											{data.reports.received} recibidas{data.reports.pending ? ` (${data.reports.pending} sin revisar)` : ""}
										</span>{" "}
										· {data.reports.made} hechas
									</dd>
								</dl>
							</section>

							<section>
								<h3 className={s.subTitle}>Últimas partidas</h3>
								{data.recentGames.length === 0 ? (
									<p className={s.muted} style={{ margin: 0 }}>
										Todavía no ha jugado.
									</p>
								) : (
									<div className={s.strip} role="list" aria-label="Últimas partidas, de la más reciente a la más antigua">
										{data.recentGames.map((g) => (
											<span
												key={g.id}
												role="listitem"
												title={`#${g.id} · ${formatDate(g.playedAt)} · ${WINNER_LABELS[g.role] ?? g.role} · ${g.canceled ? "cancelada" : g.won ? "ganó" : "perdió"}`}
												aria-label={`Partida ${g.id}: ${g.canceled ? "cancelada" : g.won ? "victoria" : "derrota"} como ${WINNER_LABELS[g.role] ?? g.role}`}
												style={{
													background: g.canceled ? WINNER_FILLS.canceled : g.won ? WINNER_FILLS[g.role] : "transparent",
													color: g.canceled || g.won ? "#fff" : WINNER_COLORS[g.role],
													boxShadow: g.won || g.canceled ? undefined : `inset 0 0 0 2px ${WINNER_COLORS[g.role]}`,
												}}
											>
												{ROLE_LETTER[g.role] ?? "?"}
											</span>
										))}
									</div>
								)}
								<p className={s.muted} style={{ margin: "6px 0 0", fontSize: ".78rem" }}>
									Relleno: ganó · contorno: perdió · gris: cancelada. Letra: J jefe, S secretario, U sindicato, B becaria.
								</p>
							</section>

							<section>
								<h3 className={s.subTitle}>Acciones</h3>
								{isMe ? (
									<div className={s.selfNote}>
										<p>
											<b>Esta es tu cuenta.</b> Desde la administración no puedes cambiar tus propios datos: hazlo desde tu perfil.
										</p>
										<Link to={`/profile/${data.id}`} className="ar-btn ar-btn--sm">
											Ir a mi perfil
										</Link>
									</div>
								) : (
									<div className={s.actionGroups}>
										<div>
											<h4 className={s.actionGroup}>Cuenta</h4>
											<div className={s.actionList}>
												<ActionRow icon={<FaPen />} title="Editar datos" note="Nombre, correo, accesos y logros" onClick={() => setDialog("edit")} />
												{!data.isGuest && (
													<ActionRow icon={<FaKey />} title="Contraseña temporal" note="Sustituye a la que tenga" onClick={() => setDialog("temp-confirm")} />
												)}
												<ActionRow icon={<FaEye />} title="Ver perfil público" note="Como lo ven los demás" to={`/profile/${data.id}`} onClick={onClose} />
											</div>
										</div>
										{canModerate && (
											<div>
												<h4 className={s.actionGroup}>Moderación</h4>
												<div className={s.actionList}>
													<ActionRow icon={<FaIdBadge />} title="Cambiar nombre" note="Si el que tiene no es adecuado" onClick={() => setDialog("rename")} />
													{data.suspension ? (
														<ActionRow icon={<FaUnlock />} title="Levantar suspensión" note="Podrá volver a entrar ya" onClick={() => setDialog("unsuspend")} />
													) : (
														<ActionRow icon={<FaBan />} title="Suspender" note="Le impide entrar y jugar un tiempo" onClick={() => setDialog("suspend")} />
													)}
												</div>
											</div>
										)}
										<div>
											<h4 className={s.actionGroup}>Zona de peligro</h4>
											<div className={`${s.actionList} ${s.actionDanger}`}>
												<ActionRow icon={<FaTrashAlt />} title="Borrar cuenta" note="No se puede deshacer" onClick={() => setDialog("delete")} />
											</div>
										</div>
									</div>
								)}
							</section>

							<section>
								<h3 className={s.subTitle}>Historial de la administración</h3>
								{data.history.length === 0 ? (
									<p className={s.muted} style={{ margin: 0 }}>
										Nadie de la administración ha tocado esta cuenta.
									</p>
								) : (
									<ul className={s.feed}>
										{data.history.map((h) => (
											<li key={h.id}>
												<time dateTime={h.at}>{formatDate(h.at).slice(0, 5)}</time>
												<span>
													<b>{h.admin}</b>: {actionLabel(h.action).toLowerCase()}
													{typeof h.details?.reason === "string" && <span className={s.muted}> · «{h.details.reason}»</span>}
												</span>
											</li>
										))}
									</ul>
								)}
							</section>
						</>
					) : null}
				</div>
			</aside>

			{data && dialog === "edit" && (
				<EditUserModal
					user={{ id: data.id, username: data.username, email: data.email ?? undefined, role: data.role, look: data.look, isGuest: data.isGuest, joinedAt: data.joinedAt }}
					onClose={() => setDialog(null)}
					onSave={async (id, payload) => {
						await api.put(`/users/${id}`, payload);
						showToast("Datos guardados.", "success");
						done();
					}}
				/>
			)}
			{data && dialog === "suspend" && <SuspendDialog user={data} onClose={() => setDialog(null)} onDone={done} />}
			{data && dialog === "rename" && <RenameDialog user={data} onClose={() => setDialog(null)} onDone={done} />}
			{data && dialog === "unsuspend" && (
				<ConfirmDialog
					title="Levantar suspensión"
					subtitle={data.username}
					text="Podrá volver a entrar y jugar desde ya."
					confirmText="Levantar"
					onClose={() => setDialog(null)}
					onConfirm={async () => {
						await api.post(`/admin/users/${data.id}/unsuspend`, {}, { hideLoader: true } as any);
						showToast("Suspensión levantada.", "success");
						done();
					}}
				/>
			)}
			{data && dialog === "delete" && (
				<ConfirmDialog
					title="Borrar cuenta"
					danger
					subtitle={data.username}
					text={`Se borrará la cuenta de ${data.username} para siempre. Con ella se van sus estadísticas, amigos y logros. No se puede deshacer. Si solo quieres apartarla un tiempo, mejor suspéndela.`}
					confirmText="Borrar para siempre"
					onClose={() => setDialog(null)}
					onConfirm={async () => {
						await api.delete(`/users/${data.id}`);
						invalidate();
						refreshBadges();
						changed();
						showToast(`Cuenta de ${data.username} borrada.`, "success");
						onClose();
					}}
				/>
			)}
			{data && dialog === "temp-confirm" && (
				<ConfirmDialog
					title="Contraseña temporal"
					danger="Precaución · Cambia su contraseña"
					subtitle={data.username}
					text={
						data.hasPassword
							? `La contraseña actual de ${data.username} dejará de funcionar y se creará otra al azar. La verás una sola vez: tendrás que pasársela para que pueda entrar.`
							: `${data.username} no tiene contraseña: entra con ${data.providers.map((p) => PROVIDER_LABELS[p] ?? p).join(" o ") || "otra cuenta"}. Se le creará una al azar, que verás una sola vez, y podrá seguir entrando como hasta ahora.`
					}
					confirmText="Crear contraseña"
					onClose={() => setDialog(null)}
					onConfirm={generateTemp}
				/>
			)}
			{data && dialog === "temp" && tempPassword && (
				<TempPasswordDialog
					username={data.username}
					password={tempPassword}
					onClose={() => {
						setTempPassword(null);
						setDialog(null);
					}}
				/>
			)}
		</>
	);
}
