// src/components/admin/control/AnnouncementsSection.tsx
// Avisos para todo el mundo y modo mantenimiento.

import { useEffect, useState } from "react";
import api from "../../../api/axios";
import { apiError, useAdminResource } from "../../../hooks/admin/useAdminResource";
import { useToastStore } from "../../../store/ui/useToastStore";
import { useAnnouncementStore } from "../../../store/ui/useAnnouncementStore";
import type { AnnouncementEntry, PublicAnnouncement } from "../../../types/admin";
import { Skel, SkeletonRegion } from "../../ui/Skeleton/Skeleton";
import { formatDateTime } from "./format";
import { Card, ErrorBox, SectionHead } from "./ui";
import s from "./ControlRoom.module.css";

const HOURS = [
	{ v: 1, label: "1 hora" },
	{ v: 6, label: "6 horas" },
	{ v: 24, label: "1 día" },
	{ v: 72, label: "3 días" },
	{ v: 168, label: "1 semana" },
	{ v: null, label: "Hasta retirarlo" },
];

export default function AnnouncementsSection() {
	const { data, loading, error, reload } = useAdminResource<{ data: AnnouncementEntry[]; current: PublicAnnouncement }>("/admin/announcements");
	const showToast = useToastStore((st) => st.showToast);
	const refreshBanner = useAnnouncementStore((st) => st.refresh);

	const [message, setMessage] = useState("");
	const [level, setLevel] = useState<"info" | "warning">("info");
	const [hours, setHours] = useState<number | null>(24);
	const [busy, setBusy] = useState(false);

	const [mEnabled, setMEnabled] = useState(false);
	const [mMessage, setMMessage] = useState("");
	const [mBusy, setMBusy] = useState(false);

	useEffect(() => {
		if (!data) return;
		setMEnabled(data.current.maintenance.enabled);
		setMMessage(data.current.maintenance.message ?? "");
	}, [data]);

	const afterChange = () => {
		reload(true);
		refreshBanner();
	};

	const publish = async (e: React.FormEvent) => {
		e.preventDefault();
		if (message.trim().length < 3) return;
		setBusy(true);
		try {
			await api.post("/admin/announcements", { message: message.trim(), level, hours }, { hideLoader: true } as any);
			showToast("Aviso publicado para todo el mundo.", "success");
			setMessage("");
			afterChange();
		} catch (err) {
			showToast(apiError(err), "danger");
		} finally {
			setBusy(false);
		}
	};

	const withdraw = async (id: number) => {
		try {
			await api.post(`/admin/announcements/${id}/withdraw`, {}, { hideLoader: true } as any);
			showToast("Aviso retirado.", "success");
			afterChange();
		} catch (err) {
			showToast(apiError(err), "danger");
		}
	};

	const saveMaintenance = async (enabled: boolean) => {
		setMBusy(true);
		try {
			const res = await api.post("/admin/maintenance", { enabled, message: mMessage.trim() || null }, { hideLoader: true } as any);
			showToast(res.data?.message ?? "Guardado.", "success");
			afterChange();
		} catch (err) {
			showToast(apiError(err), "danger");
		} finally {
			setMBusy(false);
		}
	};

	if (loading && !data) {
		return (
			<SkeletonRegion label="Cargando avisos">
				<Skel w={260} h={36} />
				<div className={s.grid2even}>
					<Skel h={260} />
					<Skel h={260} />
				</div>
			</SkeletonRegion>
		);
	}
	if (error && !data) return <ErrorBox message={error} onRetry={() => reload()} />;
	if (!data) return null;

	const active = data.data.find((a) => a.isActive);

	return (
		<>
			<SectionHead title="Avisos y mantenimiento" kicker="Lo que publiques aquí aparece arriba en todas las páginas" />

			<div className={s.grid2even} style={{ marginTop: 0 }}>
				<Card title="Publicar un aviso" note={active ? "sustituirá al actual" : undefined}>
					<form className={s.stack} onSubmit={publish}>
						<label className={s.field}>
							Mensaje
							<textarea
								value={message}
								onChange={(e) => setMessage(e.target.value)}
								maxLength={280}
								placeholder="Por ejemplo: esta noche a las 23:00 reiniciamos el servidor unos minutos."
								required
							/>
							<span style={{ textAlign: "right", textTransform: "none", letterSpacing: 0 }}>{message.length} / 280</span>
						</label>
						<div className={s.field}>
							Tipo
							<div className={s.chips} role="group" aria-label="Tipo de aviso">
								<button type="button" className={s.chipBtn} aria-pressed={level === "info"} onClick={() => setLevel("info")}>
									Información
								</button>
								<button type="button" className={s.chipBtn} aria-pressed={level === "warning"} onClick={() => setLevel("warning")}>
									Importante
								</button>
							</div>
						</div>
						<label className={s.field}>
							Se quita solo
							<select value={hours ?? ""} onChange={(e) => setHours(e.target.value ? Number(e.target.value) : null)}>
								{HOURS.map((h) => (
									<option key={String(h.v)} value={h.v ?? ""}>
										{h.label}
									</option>
								))}
							</select>
						</label>
						{message.trim() && (
							<div>
								<div className={s.subTitle}>Así se verá</div>
								<div
									style={{
										padding: "8px 12px",
										background: level === "warning" ? "#f6d36b" : "var(--ar-relleno-teal)",
										color: level === "warning" ? "var(--ar-tinta-fija)" : "#fff",
										fontWeight: 600,
										fontSize: ".9rem",
									}}
								>
									{message}
								</div>
							</div>
						)}
						<div>
							<button type="submit" className="ar-btn ar-btn--sm" disabled={busy || message.trim().length < 3}>
								{busy ? "Publicando…" : "Publicar aviso"}
							</button>
						</div>
					</form>
				</Card>

				<Card title="Modo mantenimiento" note={data.current.maintenance.enabled ? "ACTIVO" : "apagado"}>
					<div className={s.stack}>
						<p className={s.dialogText} style={{ margin: 0 }}>
							Mientras esté activo, nadie salvo la administración puede crear salas ni unirse a ellas. Las partidas en curso siguen hasta terminar.
						</p>
						<label className={s.field}>
							Mensaje para los jugadores
							<input value={mMessage} onChange={(e) => setMMessage(e.target.value)} maxLength={280} placeholder="Estamos actualizando el juego. Volvemos enseguida." />
						</label>
						<div className={s.actions}>
							{data.current.maintenance.enabled ? (
								<>
									<button type="button" className="ar-btn ar-btn--sm" disabled={mBusy} onClick={() => saveMaintenance(false)}>
										Desactivar mantenimiento
									</button>
									<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" disabled={mBusy} onClick={() => saveMaintenance(true)}>
										Guardar mensaje
									</button>
								</>
							) : (
								<button type="button" className="ar-btn ar-btn--sm ar-btn--peligro" disabled={mBusy} onClick={() => saveMaintenance(true)}>
									Activar mantenimiento
								</button>
							)}
						</div>
						{mEnabled && (
							<p className={`${s.stamp} ${s.bad}`} style={{ alignSelf: "flex-start", margin: "4px 0 0" }}>
								Salas cerradas a nuevas partidas
							</p>
						)}
					</div>
				</Card>
			</div>

			<div style={{ marginTop: 12 }}>
				<Card title="Últimos avisos">
					{data.data.length === 0 ? (
						<p className={s.muted} style={{ margin: 0 }}>
							Aún no se ha publicado ningún aviso.
						</p>
					) : (
						<div className={s.tableWrap}>
							<table className={s.table}>
								<thead>
									<tr>
										<th>Aviso</th>
										<th>Estado</th>
										<th className={s.hideSm}>Publicado</th>
										<th>
											<span className="sr-only">Acciones</span>
										</th>
									</tr>
								</thead>
								<tbody>
									{data.data.map((a) => (
										<tr key={a.id}>
											<td>
												{a.level === "warning" && <span className={`${s.chip} ${s.warn}`} style={{ marginRight: 6 }}>Importante</span>}
												{a.message}
											</td>
											<td>
												{a.isActive ? (
													<span className={`${s.chip} ${s.ok}`}>
														Visible{a.expiresAt ? ` hasta ${formatDateTime(a.expiresAt)}` : ""}
													</span>
												) : (
													<span className={`${s.chip} ${s.muted}`}>Retirado</span>
												)}
											</td>
											<td className={`${s.num} ${s.hideSm}`} style={{ textAlign: "left" }}>
												{formatDateTime(a.createdAt)}
												{a.author ? ` · ${a.author}` : ""}
											</td>
											<td style={{ textAlign: "right" }}>
												{a.isActive && (
													<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => withdraw(a.id)}>
														Retirar
													</button>
												)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</Card>
			</div>
		</>
	);
}
