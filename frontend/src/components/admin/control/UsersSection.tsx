// src/components/admin/control/UsersSection.tsx
// Usuarios: búsqueda, filtros, orden, alta, CSV y acceso al expediente.

import { useEffect, useState } from "react";
import { FaFileCsv, FaSync, FaUserPlus } from "react-icons/fa";
import api from "../../../api/axios";
import { apiError, downloadFile, useAdminResource } from "../../../hooks/admin/useAdminResource";
import { useAuthStore } from "../../../store/auth/useAuthStore";
import { useAdminUsersStore } from "../../../store/admin/useAdminUsersStore";
import { useToastStore } from "../../../store/ui/useToastStore";
import type { Paginated } from "../../../types/admin";
import type { UserRecord } from "../../../types/user";
import { SkeletonRegion, SkeletonRows } from "../../ui/Skeleton/Skeleton";
import CreateUserModal from "../users/CreateUserModal";
import { useControlRoom } from "./context";
import { formatDate, timeAgo } from "./format";
import { Avatar, Empty, ErrorBox, Pager, SectionHead } from "./ui";
import s from "./ControlRoom.module.css";
import { levelFromXp } from "../../../utils/experience";

type SortField = "username" | "joinedAt" | "lastSeenAt" | "totalXp";


export default function UsersSection() {
	const { openDossier, version } = useControlRoom();
	const myId = useAuthStore((st) => st.id);
	const showToast = useToastStore((st) => st.showToast);
	const invalidate = useAdminUsersStore((st) => st.invalidateCache);

	const [search, setSearch] = useState("");
	const [debounced, setDebounced] = useState("");
	const [role, setRole] = useState("all");
	const [status, setStatus] = useState("all");
	const [sort, setSort] = useState<{ field: SortField; dir: "asc" | "desc" }>({ field: "joinedAt", dir: "desc" });
	const [page, setPage] = useState(1);
	const [creating, setCreating] = useState(false);
	const [exporting, setExporting] = useState(false);

	useEffect(() => {
		const t = window.setTimeout(() => {
			setDebounced(search.trim());
			setPage(1);
		}, 400);
		return () => window.clearTimeout(t);
	}, [search]);

	const q = new URLSearchParams({
		page: String(page),
		search: debounced,
		role,
		status,
		sortField: sort.field,
		sortDir: sort.dir,
	});
	const { data, loading, error, reload } = useAdminResource<Paginated<UserRecord>>(`/users?${q}`);
	const users = data?.data ?? [];

	// Recargar en silencio si se ha tocado alguna cuenta desde el expediente
	useEffect(() => {
		if (version > 0) reload(true);
	}, [version, reload]);

	const sortBy = (field: SortField) => {
		setSort((cur) => ({ field, dir: cur.field === field && cur.dir === "desc" ? "asc" : "desc" }));
		setPage(1);
	};
	const arrow = (f: SortField) => (sort.field === f ? (sort.dir === "desc" ? " ▼" : " ▲") : "");
	const ariaSort = (f: SortField) => (sort.field === f ? (sort.dir === "desc" ? "descending" : "ascending") : undefined);

	const exportCsv = async () => {
		setExporting(true);
		try {
			await downloadFile(`/admin/export/users?${new URLSearchParams({ search: debounced, role, status })}`, "usuarios.csv");
		} catch (e) {
			showToast(apiError(e, "No se ha podido exportar."), "danger");
		} finally {
			setExporting(false);
		}
	};

	const create = async (payload: { username: string; email: string; password: string; role: string }) => {
		await api.post("/users", payload);
		invalidate();
		setCreating(false);
		showToast(`Cuenta de ${payload.username} creada.`, "success");
		reload(true);
	};

	return (
		<>
			<SectionHead title="Usuarios" kicker={data ? `${data.meta.total} ${status === "suspended" ? "suspendidos" : "en total"}` : "Plantilla"}>
				<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => reload()}>
					<FaSync aria-hidden="true" /> Actualizar
				</button>
				<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={exportCsv} disabled={exporting}>
					<FaFileCsv aria-hidden="true" /> {exporting ? "Preparando…" : "Exportar CSV"}
				</button>
				<button type="button" className="ar-btn ar-btn--sm" onClick={() => setCreating(true)}>
					<FaUserPlus aria-hidden="true" /> Nueva cuenta
				</button>
			</SectionHead>

			<div className={s.toolbar}>
				<label className={`${s.field} ${s.grow}`}>
					Buscar
					<input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nombre o correo…" />
				</label>
				<label className={s.field}>
					Tipo
					<select
						value={role}
						onChange={(e) => {
							setRole(e.target.value);
							setPage(1);
						}}
					>
						<option value="all">Todos</option>
						<option value="user">Empleados</option>
						<option value="admin">Administración</option>
						<option value="guest">Invitados</option>
					</select>
				</label>
				<div className={s.field}>
					Estado
					<div className={s.chips} role="group" aria-label="Estado">
						{[
							["all", "Todos"],
							["suspended", "Suspendidos"],
						].map(([v, l]) => (
							<button
								key={v}
								type="button"
								className={s.chipBtn}
								aria-pressed={status === v}
								onClick={() => {
									setStatus(v);
									setPage(1);
								}}
							>
								{l}
							</button>
						))}
					</div>
				</div>
			</div>

			{loading && !data ? (
				<SkeletonRegion label="Cargando usuarios">
					<SkeletonRows rows={8} avatar={true} cols={4} />
				</SkeletonRegion>
			) : error && !data ? (
				<ErrorBox message={error} onRetry={() => reload()} />
			) : users.length === 0 ? (
				<Empty>{status === "suspended" ? "No hay nadie suspendido." : "Nadie coincide con la búsqueda."}</Empty>
			) : (
				<div className={s.card} style={{ opacity: loading ? 0.6 : 1 }}>
					<div className={s.tableWrap}>
						<table className={s.table}>
							<thead>
								<tr>
									<th aria-sort={ariaSort("username")}>
										<button type="button" className={s.sortBtn} onClick={() => sortBy("username")}>
											Empleado{arrow("username")}
										</button>
									</th>
									<th>Estado</th>
									<th aria-sort={ariaSort("totalXp")} className={s.hideSm}>
										<button type="button" className={s.sortBtn} onClick={() => sortBy("totalXp")}>
											Nivel{arrow("totalXp")}
										</button>
									</th>
									<th aria-sort={ariaSort("lastSeenAt")}>
										<button type="button" className={s.sortBtn} onClick={() => sortBy("lastSeenAt")}>
											Última vez{arrow("lastSeenAt")}
										</button>
									</th>
									<th aria-sort={ariaSort("joinedAt")} className={s.hideSm}>
										<button type="button" className={s.sortBtn} onClick={() => sortBy("joinedAt")}>
											Alta{arrow("joinedAt")}
										</button>
									</th>
								</tr>
							</thead>
							<tbody>
								{users.map((u) => (
									// Se abre pulsando en cualquier parte de la fila. Con teclado, desde el botón del nombre
									<tr
										key={u.id}
										className={`${s.rowLink} ${String(u.id) === String(myId) ? s.rowMe : ""}`}
										onClick={() => {
											// Si se estaba seleccionando texto (por ejemplo, el correo), no se abre
											if (!window.getSelection()?.toString()) openDossier(u.id);
										}}
									>
										<td>
											<span className={s.who}>
												<Avatar name={u.username} look={u.look} />
												<span style={{ minWidth: 0 }}>
													<button type="button" className={s.linkBtn} aria-label={`Abrir el expediente de ${u.username}`}>
														{u.username}
													</button>
													{String(u.id) === String(myId) && <span className={s.meTag}>Eres tú</span>}
													<span className={s.muted} style={{ display: "block", fontWeight: 400, fontSize: ".78rem", overflow: "hidden", textOverflow: "ellipsis" }}>
														{u.isGuest ? "Invitado" : u.email}
													</span>
												</span>
											</span>
										</td>
										<td>
											{u.suspension ? (
												<span className={`${s.stamp} ${s.bad}`} title={u.suspension.reason ?? undefined}>
													Suspendido
												</span>
											) : u.role === "admin" ? (
												<span className={`${s.chip} ${s.info}`}>Administración</span>
											) : u.isGuest ? (
												<span className={`${s.chip} ${s.muted}`}>Invitado</span>
											) : (
												<span className={`${s.chip} ${s.ok}`}>Activo</span>
											)}
										</td>
										<td className={`${s.num} ${s.hideSm}`} style={{ textAlign: "left" }}>
											{u.isGuest ? "—" : `Nv. ${levelFromXp(u.totalXp ?? 0)}`}
										</td>
										<td className={s.num} style={{ textAlign: "left" }} title={u.lastSeenAt ?? undefined}>
											{timeAgo(u.lastSeenAt)}
										</td>
										<td className={`${s.num} ${s.hideSm}`} style={{ textAlign: "left" }}>
											{formatDate(u.joinedAt)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<Pager page={data!.meta.current_page} lastPage={data!.meta.last_page} total={data!.meta.total} onPage={setPage} />
				</div>
			)}

			{creating && <CreateUserModal onClose={() => setCreating(false)} onCreate={create} />}
		</>
	);
}
