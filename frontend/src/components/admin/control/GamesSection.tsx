// src/components/admin/control/GamesSection.tsx
// Partidas terminadas: filtros, tabla y exportación a CSV.

import { useEffect, useState } from "react";
import { FaFileCsv, FaSync } from "react-icons/fa";
import { useGamesData } from "../../../hooks/admin/useGamesData";
import { apiError, downloadFile } from "../../../hooks/admin/useAdminResource";
import { useToastStore } from "../../../store/ui/useToastStore";
import { SkeletonRegion, SkeletonRows } from "../../ui/Skeleton/Skeleton";
import { useControlRoom } from "./context";
import { WINNER_COLORS, WINNER_LABELS, formatDateTime, formatDuration } from "./format";
import type { WinnerKey } from "../../../types/admin";
import { Empty, Pager, SectionHead } from "./ui";
import s from "./ControlRoom.module.css";

const ROLE_SHORT: Record<string, string> = { boss: "Jefe", secretary: "Secretario", union: "Sindicato", intern: "Becaria" };

export default function GamesSection() {
	const { games, loading, fetchGames, totalPages, totalCount } = useGamesData();
	const { openDossier } = useControlRoom();
	const showToast = useToastStore((st) => st.showToast);
	const [winner, setWinner] = useState("all");
	const [players, setPlayers] = useState<number | "all">("all");
	const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
	const [page, setPage] = useState(1);
	const [exporting, setExporting] = useState(false);

	useEffect(() => {
		fetchGames(page, winner, players, "createdAt", sortDir);
	}, [fetchGames, page, winner, players, sortDir]);

	const exportCsv = async () => {
		setExporting(true);
		try {
			const q = new URLSearchParams({ winner, players: String(players) });
			await downloadFile(`/admin/export/games?${q}`, "partidas.csv");
		} catch (e) {
			showToast(apiError(e, "No se ha podido exportar."), "danger");
		} finally {
			setExporting(false);
		}
	};

	return (
		<>
			<SectionHead title="Partidas" kicker={`${totalCount} registradas`}>
				<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={() => fetchGames(page, winner, players, "createdAt", sortDir, true)}>
					<FaSync aria-hidden="true" /> Actualizar
				</button>
				<button type="button" className="ar-btn ar-btn--sm" onClick={exportCsv} disabled={exporting}>
					<FaFileCsv aria-hidden="true" /> {exporting ? "Preparando…" : "Exportar CSV"}
				</button>
			</SectionHead>

			<div className={s.toolbar}>
				<label className={s.field}>
					Ganador
					<select
						value={winner}
						onChange={(e) => {
							setWinner(e.target.value);
							setPage(1);
						}}
					>
						<option value="all">Todos</option>
						{(Object.keys(WINNER_LABELS) as WinnerKey[]).map((k) => (
							<option key={k} value={k}>
								{WINNER_LABELS[k]}
							</option>
						))}
					</select>
				</label>
				<label className={s.field}>
					Jugadores
					<select
						value={players}
						onChange={(e) => {
							setPlayers(e.target.value === "all" ? "all" : Number(e.target.value));
							setPage(1);
						}}
					>
						<option value="all">Cualquiera</option>
						{[3, 4, 5, 6].map((n) => (
							<option key={n} value={n}>
								{n} jugadores
							</option>
						))}
					</select>
				</label>
				<label className={s.field}>
					Orden
					<select
						value={sortDir}
						onChange={(e) => {
							setSortDir(e.target.value as "asc" | "desc");
							setPage(1);
						}}
					>
						<option value="desc">Más recientes</option>
						<option value="asc">Más antiguas</option>
					</select>
				</label>
			</div>

			{loading && games.length === 0 ? (
				<SkeletonRegion label="Cargando partidas">
					<SkeletonRows rows={8} avatar={false} cols={4} />
				</SkeletonRegion>
			) : games.length === 0 ? (
				<Empty>No hay partidas con estos filtros.</Empty>
			) : (
				<div className={s.card} style={{ opacity: loading ? 0.6 : 1 }}>
					<div className={s.tableWrap}>
						<table className={s.table}>
							<thead>
								<tr>
									<th>Nº</th>
									<th>Resultado</th>
									<th>Jugadores</th>
									<th className={s.hideSm}>Rondas</th>
									<th className={s.hideSm}>Duración</th>
									<th>Fecha</th>
								</tr>
							</thead>
							<tbody>
								{games.map((g) => {
									const w = g.winnerRole as WinnerKey;
									return (
										<tr key={g.id}>
											<td className={s.num} style={{ textAlign: "left" }}>
												#{g.id}
											</td>
											<td>
												<span className={s.stamp} style={{ color: WINNER_COLORS[w] ?? "inherit" }}>
													{w === "canceled" ? "Cancelada" : WINNER_LABELS[w] ?? g.winnerRole}
												</span>
												{g.bots > 0 && (
													<span className={`${s.chip} ${s.muted}`} style={{ marginLeft: 6 }}>
														{g.bots} {g.bots === 1 ? "bot" : "bots"}
													</span>
												)}
											</td>
											<td>
												<span style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
													{g.players?.map((p, i) => {
														const text = `${p.displayName} · ${ROLE_SHORT[p.stats.role] ?? p.stats.role}`;
														const style = {
															fontWeight: p.stats.hasWon ? 800 : 500,
															color: p.stats.hasWon ? "var(--ar-beca)" : undefined,
														};
														return p.userId && !p.isGuest ? (
															<button
																key={i}
																type="button"
																className={s.chip}
																style={{ ...style, background: "var(--ar-superficie)", cursor: "pointer", textTransform: "none" }}
																onClick={() => openDossier(p.userId!)}
																title="Ver expediente"
															>
																{text}
															</button>
														) : (
															<span key={i} className={`${s.chip} ${s.muted}`} style={{ ...style, textTransform: "none" }}>
																{text}
															</span>
														);
													})}
												</span>
											</td>
											<td className={`${s.num} ${s.hideSm}`} style={{ textAlign: "left" }}>
												{g.totalRounds}
											</td>
											<td className={`${s.num} ${s.hideSm}`} style={{ textAlign: "left" }}>
												{formatDuration(g.durationSeconds)}
											</td>
											<td className={s.num} style={{ textAlign: "left" }}>
												{formatDateTime(g.playedAt)}
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
					<Pager page={page} lastPage={totalPages} total={totalCount} onPage={setPage} />
				</div>
			)}
		</>
	);
}
