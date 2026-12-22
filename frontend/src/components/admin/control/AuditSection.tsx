// src/components/admin/control/AuditSection.tsx
// Registro de todo lo que hace la administración.

import { useState } from "react";
import { FaSync } from "react-icons/fa";
import { useAdminResource } from "../../../hooks/admin/useAdminResource";
import type { AdminActionEntry, Paginated } from "../../../types/admin";
import { SkeletonRegion, SkeletonRows } from "../../ui/Skeleton/Skeleton";
import { useControlRoom } from "./context";
import { ACTION_LABELS, REASON_LABELS, actionLabel, formatDateTime } from "./format";
import { Empty, ErrorBox, Pager, SectionHead } from "./ui";
import s from "./ControlRoom.module.css";

const GROUPS: { v: string; label: string }[] = [
	{ v: "", label: "Todas" },
	{ v: "user.", label: "Cuentas" },
	{ v: "moderation.", label: "Revisiones" },
	{ v: "report.", label: "Denuncias" },
	{ v: "room.", label: "Salas" },
	{ v: "announcement.", label: "Avisos" },
	{ v: "maintenance.", label: "Mantenimiento" },
	{ v: "export.", label: "Exportaciones" },
	{ v: "system.", label: "Sistema" },
];

/** Resumen legible de los detalles guardados */
function detailText(a: AdminActionEntry): string {
	const d = a.details ?? {};
	const parts: string[] = [];
	if (a.action === "user.suspend") parts.push(d.days ? `${d.days} días` : "indefinida");
	if (typeof d.reason === "string") parts.push(REASON_LABELS[d.reason as keyof typeof REASON_LABELS] ?? `«${d.reason}»`);
	if (typeof d.from === "string" && typeof d.to === "string") parts.push(`${d.from} → ${d.to}`);
	else if (typeof d.from === "string") parts.push(`antes: ${d.from}`);
	if (Array.isArray(d.fields) && d.fields.length) parts.push(`campos: ${d.fields.join(", ")}`);
	if (typeof d.note === "string" && d.note) parts.push(`«${d.note}»`);
	if (Array.isArray(d.players) && d.players.length) parts.push(`${d.players.length} jugadores dentro`);
	if (typeof d.role === "string" && a.action === "user.create") parts.push(d.role === "admin" ? "administración" : "empleado");
	if (typeof d.message === "string" && d.message) parts.push(`«${d.message}»`);
	return parts.join(" · ");
}

export default function AuditSection() {
	const { openDossier } = useControlRoom();
	const [group, setGroup] = useState("");
	const [admin, setAdmin] = useState("");
	const [page, setPage] = useState(1);
	const q = new URLSearchParams({ page: String(page), action: group, admin: admin.trim() });
	const { data, loading, error, reload } = useAdminResource<Paginated<AdminActionEntry>>(`/admin/actions?${q}`);
	const rows = data?.data ?? [];

	return (
		<>
			<SectionHead title="Registro de acciones" kicker={`${data?.meta.total ?? "…"} anotaciones · cada cambio de la administración queda aquí`}>
				<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => reload()}>
					<FaSync aria-hidden="true" /> Actualizar
				</button>
			</SectionHead>

			<div className={s.toolbar}>
				<label className={s.field}>
					Tipo
					<select
						value={group}
						onChange={(e) => {
							setGroup(e.target.value);
							setPage(1);
						}}
					>
						{GROUPS.map((g) => (
							<option key={g.v} value={g.v}>
								{g.label}
							</option>
						))}
					</select>
				</label>
				<label className={`${s.field} ${s.grow}`}>
					Quién
					<input
						type="search"
						value={admin}
						onChange={(e) => {
							setAdmin(e.target.value);
							setPage(1);
						}}
						placeholder="Nombre de quien lo hizo…"
					/>
				</label>
			</div>

			{loading && !data ? (
				<SkeletonRegion label="Cargando el registro">
					<SkeletonRows rows={10} avatar={false} cols={3} />
				</SkeletonRegion>
			) : error && !data ? (
				<ErrorBox message={error} onRetry={() => reload()} />
			) : rows.length === 0 ? (
				<Empty>No hay anotaciones con estos filtros.</Empty>
			) : (
				<div className={s.card} style={{ opacity: loading ? 0.6 : 1 }}>
					<div className={s.tableWrap}>
						<table className={s.table}>
							<thead>
								<tr>
									<th>Cuándo</th>
									<th>Quién</th>
									<th>Qué hizo</th>
									<th>Sobre</th>
								</tr>
							</thead>
							<tbody>
								{rows.map((a) => {
									const detail = detailText(a);
									const isUser = a.targetType === "user" && a.targetId;
									return (
										<tr key={a.id}>
											<td className={s.num} style={{ textAlign: "left" }}>
												{formatDateTime(a.at)}
											</td>
											<td style={{ fontWeight: 700 }}>{a.adminName}</td>
											<td>
												{ACTION_LABELS[a.action] ? actionLabel(a.action) : a.action}
												{detail && (
													<span className={s.muted} style={{ display: "block", fontSize: ".8rem" }}>
														{detail}
													</span>
												)}
											</td>
											<td>
												{isUser ? (
													<button type="button" className={s.linkBtn} onClick={() => openDossier(Number(a.targetId))}>
														{a.targetLabel ?? `#${a.targetId}`}
													</button>
												) : (
													(a.targetLabel ?? "—")
												)}
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
					<Pager page={data!.meta.current_page} lastPage={data!.meta.last_page} total={data!.meta.total} onPage={setPage} />
				</div>
			)}
		</>
	);
}
