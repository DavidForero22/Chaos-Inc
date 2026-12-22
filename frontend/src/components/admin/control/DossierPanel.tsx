// src/components/admin/control/DossierPanel.tsx
// Expediente de un usuario: datos, estadísticas, denuncias, historial y acciones.

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaTimes } from "react-icons/fa";
import api from "../../../api/axios";
import { apiError, useAdminResource } from "../../../hooks/admin/useAdminResource";
import { useAuthStore } from "../../../store/auth/useAuthStore";
import { useAdminUsersStore } from "../../../store/admin/useAdminUsersStore";
import { useToastStore } from "../../../store/ui/useToastStore";
import type { Dossier, RoleKey } from "../../../types/admin";
import { Skel, SkeletonRegion } from "../../ui/Skeleton/Skeleton";
import EditUserModal from "../users/EditUserModal";
import { useControlRoom } from "./context";
import { ConfirmDialog, RenameDialog, SuspendDialog, TempPasswordDialog } from "./dialogs";
import { WINNER_COLORS, WINNER_LABELS, actionLabel, formatDate, formatDateTime, timeAgo } from "./format";
import { Avatar, ErrorBox } from "./ui";
import s from "./ControlRoom.module.css";

const PROVIDER_LABELS: Record<string, string> = { google: "Google", discord: "Discord" };
const ROLE_LETTER: Record<RoleKey, string> = { boss: "J", secretary: "S", union: "U", intern: "B" };

type Dialog = "edit" | "suspend" | "unsuspend" | "rename" | "avatar" | "delete" | "temp" | null;

export default function DossierPanel({ userId, onClose }: { userId: number; onClose: () => void }) {
	const { data, loading, error, reload } = useAdminResource<Dossier>(`/admin/users/${userId}/dossier`);
	const { refreshBadges, changed } = useControlRoom();
	const myId = useAuthStore((st) => st.id);
	const invalidate = useAdminUsersStore((st) => st.invalidateCache);
	const showToast = useToastStore((st) => st.showToast);
	const [dialog, setDialog] = useState<Dialog>(null);
	const [tempPassword, setTempPassword] = useState<string | null>(null);
	const closeRef = useRef<HTMLButtonElement>(null);

	// Foco al abrir, Escape para cerrar (si no hay un diálogo encima) y bloqueo del scroll de fondo
	useEffect(() => {
		closeRef.current?.focus();
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = prev;
		};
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
	const canModerate = data && !isMe && data.role !== "admin";

	const generateTemp = async () => {
		try {
			const res = await api.post(`/users/${userId}/temp-password`, {}, { hideLoader: true } as any);
			setTempPassword(res.data.temp_password);
			setDialog("temp");
			reload(true);
		} catch (e) {
			showToast(apiError(e), "danger");
		}
	};

	return (
		<>
			<div className={s.drawerBackdrop} onClick={onClose} aria-hidden="true" />
			<aside className={s.drawer} role="dialog" aria-modal="true" aria-labelledby="dossier-title">
				<header className={s.drawerHead}>
					{data ? <Avatar name={data.username} src={data.avatar} size={56} /> : <Skel w={56} h={56} />}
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
													background: g.canceled ? "#b9bec2" : g.won ? WINNER_COLORS[g.role] : "transparent",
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
								<div className={s.actions}>
									<button type="button" className="ar-btn ar-btn--sm" onClick={() => setDialog("edit")}>
										Editar datos
									</button>
									{!data.isGuest && (
										<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={generateTemp}>
											Contraseña temporal
										</button>
									)}
									<Link to={`/profile/${data.id}`} className="ar-btn ar-btn--sm ar-btn--sec">
										Ver perfil público
									</Link>
								</div>
								{canModerate && (
									<div className={s.actions} style={{ marginTop: 8 }}>
										<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => setDialog("rename")}>
											Cambiar nombre
										</button>
										{data.avatar && (
											<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => setDialog("avatar")}>
												Quitar foto
											</button>
										)}
										{data.suspension ? (
											<button type="button" className="ar-btn ar-btn--sm" onClick={() => setDialog("unsuspend")}>
												Levantar suspensión
											</button>
										) : (
											<button type="button" className="ar-btn ar-btn--sm ar-btn--peligro" onClick={() => setDialog("suspend")}>
												Suspender
											</button>
										)}
									</div>
								)}
								{!isMe && (
									<div className={s.dangerZone} style={{ marginTop: 12 }}>
										<button type="button" className="ar-btn ar-btn--sm ar-btn--peligro" onClick={() => setDialog("delete")}>
											Borrar cuenta
										</button>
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
					user={{ id: data.id, username: data.username, email: data.email ?? undefined, role: data.role, avatar: data.avatar, isGuest: data.isGuest, joinedAt: data.joinedAt }}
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
			{data && dialog === "avatar" && (
				<ConfirmDialog
					title="Quitar foto"
					danger
					subtitle={data.username}
					text="Se borrará su foto de perfil y volverá a mostrar sus iniciales. Podrá subir otra."
					confirmText="Quitar foto"
					onClose={() => setDialog(null)}
					onConfirm={async () => {
						await api.post(`/admin/users/${data.id}/remove-avatar`, {}, { hideLoader: true } as any);
						showToast("Foto quitada.", "success");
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
