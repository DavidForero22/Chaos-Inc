// src/components/admin/control/ModerationSection.tsx
// Moderación: denuncias de jugadores y revisión de nombres y fotos.

import { useEffect, useState } from "react";
import { FaSync } from "react-icons/fa";
import api from "../../../api/axios";
import { apiError, useAdminResource } from "../../../hooks/admin/useAdminResource";
import { useToastStore } from "../../../store/ui/useToastStore";
import type { ModerationQueue, Paginated, PlayerReport } from "../../../types/admin";
import { getFullAvatarUrl } from "../../../utils/avatar";
import { Skel, SkeletonRegion } from "../../ui/Skeleton/Skeleton";
import ModalLayout from "../../ui/Modals/ModalLayout";
import { useControlRoom } from "./context";
import { RenameDialog, SuspendDialog } from "./dialogs";
import { REASON_LABELS, formatDateTime, timeAgo } from "./format";
import { Avatar, Card, Empty, ErrorBox, Pager, SectionHead } from "./ui";
import s from "./ControlRoom.module.css";

type Tab = "reports" | "names" | "avatars";
type ReportStatus = "pending" | "resolved" | "dismissed" | "all";

const STATUS_LABELS: Record<Exclude<ReportStatus, "all">, string> = {
	pending: "Sin revisar",
	resolved: "Resuelta",
	dismissed: "Descartada",
};

// ── Denuncias ──
function ReportsPanel() {
	const { openDossier, refreshBadges, changed, version } = useControlRoom();
	const showToast = useToastStore((st) => st.showToast);
	const [status, setStatus] = useState<ReportStatus>("pending");
	const [page, setPage] = useState(1);
	const [resolving, setResolving] = useState<{ report: PlayerReport; status: "resolved" | "dismissed" } | null>(null);
	const [note, setNote] = useState("");
	const [busy, setBusy] = useState(false);
	const [suspending, setSuspending] = useState<PlayerReport | null>(null);

	const { data, loading, error, reload } = useAdminResource<Paginated<PlayerReport>>(`/admin/reports?status=${status}&page=${page}`);

	useEffect(() => {
		if (version > 0) reload(true);
	}, [version, reload]);

	const resolve = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!resolving) return;
		setBusy(true);
		try {
			const res = await api.post(
				`/admin/reports/${resolving.report.id}/resolve`,
				{ status: resolving.status, note: note.trim() || null },
				{ hideLoader: true } as any,
			);
			showToast(res.data?.message ?? "Hecho.", "success");
			setResolving(null);
			setNote("");
			refreshBadges();
			reload(true);
		} catch (err) {
			showToast(apiError(err), "danger");
		} finally {
			setBusy(false);
		}
	};

	const reports = data?.data ?? [];

	return (
		<>
			<div className={s.chips} role="group" aria-label="Estado de las denuncias" style={{ marginBottom: 12 }}>
				{(["pending", "resolved", "dismissed", "all"] as ReportStatus[]).map((st) => (
					<button
						key={st}
						type="button"
						className={s.chipBtn}
						aria-pressed={status === st}
						onClick={() => {
							setStatus(st);
							setPage(1);
						}}
					>
						{st === "all" ? "Todas" : STATUS_LABELS[st]}
					</button>
				))}
			</div>

			{loading && !data ? (
				<SkeletonRegion label="Cargando denuncias">
					<Skel h={110} />
					<Skel h={110} />
				</SkeletonRegion>
			) : error && !data ? (
				<ErrorBox message={error} onRetry={() => reload()} />
			) : reports.length === 0 ? (
				<Empty>{status === "pending" ? "No hay denuncias pendientes." : "No hay denuncias con este estado."}</Empty>
			) : (
				<div className={s.stack}>
					{reports.map((r) => (
						<article key={r.id} className={s.card} style={{ borderLeft: `5px solid ${r.status === "pending" ? "var(--ar-sello)" : "#b9bec2"}` }}>
							<div style={{ display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
								<Avatar name={r.reportedName} src={r.reportedAvatar} size={42} />
								<div style={{ flex: 1, minWidth: 200 }}>
									<div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
										{r.reportedId ? (
											<button type="button" className={s.linkBtn} style={{ fontSize: "1.02rem" }} onClick={() => openDossier(r.reportedId!)}>
												{r.reportedName}
											</button>
										) : (
											<b>{r.reportedName}</b>
										)}
										<span className={`${s.stamp} ${s.bad}`}>{REASON_LABELS[r.reason]}</span>
										{r.reportedSuspended && <span className={`${s.chip} ${s.bad}`}>Ya suspendido</span>}
									</div>
									<div className={s.roomMeta} style={{ marginTop: 4 }}>
										Denunciado por{" "}
										{r.reporterId ? (
											<button type="button" className={s.linkBtn} style={{ fontSize: "inherit", fontFamily: "inherit" }} onClick={() => openDossier(r.reporterId!)}>
												{r.reporterName}
											</button>
										) : (
											r.reporterName
										)}{" "}
										· {timeAgo(r.createdAt)}
										{r.gameId ? ` · partida #${r.gameId}` : r.roomId ? ` · sala ${r.roomId}` : ""}
									</div>
									{r.comment && (
										<blockquote style={{ margin: "8px 0 0", padding: "6px 10px", borderLeft: "3px solid #c9b07c", background: "#fff", fontFamily: "var(--ar-boli)", fontSize: "1.05rem" }}>
											{r.comment}
										</blockquote>
									)}
									{r.status !== "pending" && (
										<p className={s.muted} style={{ margin: "8px 0 0", fontSize: ".85rem" }}>
											<b>{STATUS_LABELS[r.status]}</b> por {r.resolvedBy ?? "—"} el {formatDateTime(r.resolvedAt)}
											{r.note ? ` · «${r.note}»` : ""}
										</p>
									)}
								</div>
								{r.status === "pending" && (
									<div className={s.actions}>
										{r.reportedId && !r.reportedSuspended && (
											<button type="button" className="ar-btn ar-btn--sm ar-btn--peligro" onClick={() => setSuspending(r)}>
												Suspender
											</button>
										)}
										<button type="button" className="ar-btn ar-btn--sm" onClick={() => setResolving({ report: r, status: "resolved" })}>
											Resuelta
										</button>
										<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => setResolving({ report: r, status: "dismissed" })}>
											Descartar
										</button>
									</div>
								)}
							</div>
						</article>
					))}
					{data && <Pager page={data.meta.current_page} lastPage={data.meta.last_page} total={data.meta.total} onPage={setPage} />}
				</div>
			)}

			{resolving && (
				<ModalLayout
					title={resolving.status === "resolved" ? "Marcar como resuelta" : "Descartar denuncia"}
					subtitle={`${resolving.report.reportedName} · ${REASON_LABELS[resolving.report.reason]}`}
					onClose={() => setResolving(null)}
					onSubmit={resolve}
					isLoading={busy}
					submitText={resolving.status === "resolved" ? "Resuelta" : "Descartar"}
					loadingText="Guardando…"
				>
					<label className={s.field} style={{ lineHeight: 1.4 }}>
						Nota interna (opcional)
						<textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder={resolving.status === "resolved" ? "Qué se ha hecho." : "Por qué no procede."} />
					</label>
				</ModalLayout>
			)}

			{suspending && suspending.reportedId && (
				<SuspendDialog
					user={{ id: suspending.reportedId, username: suspending.reportedName }}
					defaultReason={`${REASON_LABELS[suspending.reason]}${suspending.comment ? `: ${suspending.comment}` : ""}`.slice(0, 255)}
					onClose={() => setSuspending(null)}
					onDone={() => {
						// La suspensión deja la denuncia lista para cerrar como resuelta
						const r = suspending;
						setSuspending(null);
						changed();
						setNote("Cuenta suspendida.");
						setResolving({ report: { ...r, reportedSuspended: true }, status: "resolved" });
					}}
				/>
			)}
		</>
	);
}

// ── Nombres y fotos ──
function QueuePanel({ tab, data, reload }: { tab: "names" | "avatars"; data: ModerationQueue; reload: () => void }) {
	const { openDossier, refreshBadges } = useControlRoom();
	const showToast = useToastStore((st) => st.showToast);
	const [renaming, setRenaming] = useState<{ id: number; username: string } | null>(null);
	const [busyId, setBusyId] = useState<number | null>(null);

	const act = async (userId: number, url: string, body: object, ok: string) => {
		setBusyId(userId);
		try {
			await api.post(url, body, { hideLoader: true } as any);
			showToast(ok, "success");
			refreshBadges();
			reload();
		} catch (e) {
			showToast(apiError(e), "danger");
		} finally {
			setBusyId(null);
		}
	};

	if (tab === "names") {
		return (
			<>
				<p className={s.summary}>Nombres que contienen palabras de la lista negra</p>
				{data.names.length === 0 ? (
					<Empty>Ningún nombre pendiente de revisar.</Empty>
				) : (
					<div className={s.card}>
						<table className={s.table}>
							<thead>
								<tr>
									<th>Nombre</th>
									<th>Contiene</th>
									<th className={s.hideSm}>Desde</th>
									<th>
										<span className="sr-only">Acciones</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{data.names.map((n) => (
									<tr key={n.userId}>
										<td>
											<span className={s.who}>
												<Avatar name={n.username} src={n.avatar} />
												<button type="button" className={s.linkBtn} onClick={() => openDossier(n.userId)}>
													{n.username}
												</button>
											</span>
										</td>
										<td>
											<span className={`${s.chip} ${s.bad}`}>{n.word}</span>
										</td>
										<td className={`${s.num} ${s.hideSm}`} style={{ textAlign: "left" }}>
											{timeAgo(n.since)}
										</td>
										<td>
											<div className={s.actions} style={{ justifyContent: "flex-end" }}>
												<button
													type="button"
													className="ar-btn ar-btn--sm ar-btn--sec"
													disabled={busyId === n.userId}
													onClick={() => act(n.userId, `/admin/users/${n.userId}/approve`, { kind: "name" }, "Nombre aprobado.")}
												>
													Es correcto
												</button>
												<button type="button" className="ar-btn ar-btn--sm ar-btn--peligro" onClick={() => setRenaming({ id: n.userId, username: n.username })}>
													Cambiar nombre
												</button>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
				{renaming && (
					<RenameDialog
						user={renaming}
						onClose={() => setRenaming(null)}
						onDone={() => {
							setRenaming(null);
							refreshBadges();
							reload();
						}}
					/>
				)}
			</>
		);
	}

	return (
		<>
			<p className={s.summary}>Fotos de perfil nuevas o cambiadas sin revisar</p>
			{data.avatars.length === 0 ? (
				<Empty>Ninguna foto pendiente de revisar.</Empty>
			) : (
				<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 12 }}>
					{data.avatars.map((a) => (
						<figure key={a.userId} className={s.card} style={{ margin: 0, padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
							<img
								src={getFullAvatarUrl(a.avatar) ?? ""}
								alt={`Foto de ${a.username}`}
								style={{ width: "100%", aspectRatio: "1", objectFit: "cover", background: "#e5d3a6" }}
								loading="lazy"
							/>
							<figcaption style={{ display: "flex", flexDirection: "column", gap: 2 }}>
								<button type="button" className={s.linkBtn} onClick={() => openDossier(a.userId)}>
									{a.username}
								</button>
								<span className={s.roomMeta}>{timeAgo(a.changedAt)}</span>
							</figcaption>
							<div style={{ display: "flex", gap: 6 }}>
								<button
									type="button"
									className="ar-btn ar-btn--sm"
									style={{ flex: 1 }}
									disabled={busyId === a.userId}
									onClick={() => act(a.userId, `/admin/users/${a.userId}/approve`, { kind: "avatar" }, "Foto aprobada.")}
								>
									Aprobar
								</button>
								<button
									type="button"
									className="ar-btn ar-btn--sm ar-btn--peligro"
									style={{ flex: 1 }}
									disabled={busyId === a.userId}
									onClick={() => act(a.userId, `/admin/users/${a.userId}/remove-avatar`, {}, "Foto quitada.")}
								>
									Quitar
								</button>
							</div>
						</figure>
					))}
				</div>
			)}
		</>
	);
}

export default function ModerationSection() {
	const [tab, setTab] = useState<Tab>("reports");
	const queue = useAdminResource<ModerationQueue>("/admin/moderation");
	const reports = useAdminResource<Paginated<PlayerReport>>("/admin/reports?status=pending&page=1");
	const { version } = useControlRoom();

	useEffect(() => {
		if (version > 0) {
			queue.reload(true);
			reports.reload(true);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [version]);

	const counts: Record<Tab, number | null> = {
		reports: reports.data?.meta.total ?? null,
		names: queue.data?.names.length ?? null,
		avatars: queue.data?.avatars.length ?? null,
	};

	const TABS: { id: Tab; label: string }[] = [
		{ id: "reports", label: "Denuncias" },
		{ id: "names", label: "Nombres" },
		{ id: "avatars", label: "Fotos" },
	];

	return (
		<>
			<SectionHead title="Moderación" kicker="Denuncias de jugadores y revisión de nombres y fotos">
				<button
					type="button"
					className="ar-btn ar-btn--sm ar-btn--sec"
					onClick={() => {
						queue.reload();
						reports.reload();
					}}
				>
					<FaSync aria-hidden="true" /> Actualizar
				</button>
			</SectionHead>

			<div className={s.chips} role="group" aria-label="Qué revisar" style={{ marginBottom: 14 }}>
				{TABS.map((t) => (
					<button
						key={t.id}
						type="button"
						aria-pressed={tab === t.id}
						className={s.chipBtn}
						onClick={() => setTab(t.id)}
					>
						{t.label}
						{counts[t.id] ? ` · ${counts[t.id]}` : ""}
					</button>
				))}
			</div>

			{tab === "reports" ? (
				<Card>
					<ReportsPanel />
				</Card>
			) : queue.loading && !queue.data ? (
				<SkeletonRegion label="Cargando la cola de revisión">
					<Skel h={200} />
				</SkeletonRegion>
			) : queue.error && !queue.data ? (
				<ErrorBox message={queue.error} onRetry={() => queue.reload()} />
			) : queue.data ? (
				<QueuePanel tab={tab} data={queue.data} reload={() => queue.reload(true)} />
			) : null}
		</>
	);
}
