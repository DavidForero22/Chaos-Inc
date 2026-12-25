// src/components/profile/GameHistory.tsx
import { useState, useRef, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { useProfileStore } from "../../../store/profile/useProfileStore";
import { ROLE_LABELS } from "../../../data/game/roles";
import type { GameRecord } from "../../../types/api";
import styles from "./GameHistory.module.css";
import viewStyles from "../RegisteredProfileView.module.css";
import { GameHistoryRow } from "./GameHistoryRow";
import { GameHistoryPagination } from "./GameHistoryPagination";

interface GameHistoryProps {
	games: GameRecord[];
	user: string | null | undefined;
}

const ITEMS_PER_PAGE = 20;

type ResultFilter = "all" | "won" | "lost";
type SortKey = "recent" | "oldest" | "rounds" | "damage";

const RESULT_FILTERS: { id: ResultFilter; label: string }[] = [
	{ id: "all", label: "Todas" },
	{ id: "won", label: "Victorias" },
	{ id: "lost", label: "Derrotas" },
];

export default function GameHistory({ games, user }: GameHistoryProps) {
	const notMyProfile = useProfileStore((s) => s.notMyProfile);
	const [currentPage, setCurrentPage] = useState(1);
	const [expandedGameId, setExpandedGameId] = useState<number | string | null>(
		null,
	);
	const historyTopRef = useRef<HTMLDivElement>(null);

	// ── Filtros y orden ──
	const [result, setResult] = useState<ResultFilter>("all");
	const [role, setRole] = useState("");
	const [mate, setMate] = useState("");
	const [sort, setSort] = useState<SortKey>("recent");

	const filteredGames = useMemo(() => {
		const q = mate.trim().toLowerCase();
		const rows = games
			.map((game) => ({
				game,
				me: game.players.find((p) => p.displayName === user),
			}))
			.filter(({ game, me }) => {
				if (!me) return false;
				if (result === "won" && !me.stats.hasWon) return false;
				if (result === "lost" && me.stats.hasWon) return false;
				if (role && me.stats.role !== role) return false;
				if (
					q &&
					!game.players.some(
						(p) => p !== me && p.displayName.toLowerCase().includes(q),
					)
				)
					return false;
				return true;
			});
		const time = (g: GameRecord) => new Date(g.playedAt).getTime();
		rows.sort((a, b) => {
			switch (sort) {
				case "oldest":
					return time(a.game) - time(b.game);
				case "rounds":
					return b.game.totalRounds - a.game.totalRounds;
				case "damage":
					return (b.me?.stats.damageDealt ?? 0) - (a.me?.stats.damageDealt ?? 0);
				default:
					return time(b.game) - time(a.game);
			}
		});
		return rows.map(({ game }) => game);
	}, [games, user, result, role, mate, sort]);

	const resetPage = () => {
		setCurrentPage(1);
		setExpandedGameId(null);
	};

	const totalPages = Math.ceil(filteredGames.length / ITEMS_PER_PAGE) || 1;
	const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
	const visibleGames = filteredGames.slice(startIndex, startIndex + ITEMS_PER_PAGE);

	const handlePageChange = useCallback(
		(newPage: number) => {
			if (newPage >= 1 && newPage <= totalPages) {
				setCurrentPage(newPage);
				setExpandedGameId(null);
				historyTopRef.current?.scrollIntoView({
					behavior: "smooth",
					block: "start",
				});
				historyTopRef.current?.focus({ preventScroll: true });
			}
		},
		[totalPages],
	);

	const toggleExpand = useCallback((gameId: number | string) => {
		setExpandedGameId((prevId) => (prevId === gameId ? null : gameId));
	}, []);

	const showingStart = startIndex + 1;
	const showingEnd = Math.min(startIndex + ITEMS_PER_PAGE, filteredGames.length);

	return (
		<section aria-labelledby="game-history-title">
			<h1 id="game-history-title" className={viewStyles.sectionTitle}>
				Historial de partidas
			</h1>

			{games.length > 0 && (
				<div className={styles.toolbar}>
					<div className={styles.field}>
						<span id="history-result-label">Resultado</span>
						<div
							className={styles.chips}
							role="group"
							aria-labelledby="history-result-label"
						>
							{RESULT_FILTERS.map((r) => (
								<button
									key={r.id}
									type="button"
									className={styles.chip}
									aria-pressed={result === r.id}
									onClick={() => {
										setResult(r.id);
										resetPage();
									}}
								>
									{r.label}
								</button>
							))}
						</div>
					</div>
					<label className={styles.field}>
						Rol
						<select
							value={role}
							onChange={(e) => {
								setRole(e.target.value);
								resetPage();
							}}
						>
							<option value="">Todos</option>
							{Object.entries(ROLE_LABELS).map(([id, label]) => (
								<option key={id} value={id}>
									{label}
								</option>
							))}
						</select>
					</label>
					<label className={`${styles.field} ${styles.grow}`}>
						Compañero
						<input
							type="search"
							value={mate}
							placeholder="Jugó con…"
							onChange={(e) => {
								setMate(e.target.value);
								resetPage();
							}}
						/>
					</label>
					<label className={styles.field}>
						Ordenar
						<select
							value={sort}
							onChange={(e) => {
								setSort(e.target.value as SortKey);
								resetPage();
							}}
						>
							<option value="recent">Más recientes</option>
							<option value="oldest">Más antiguas</option>
							<option value="rounds">Más rondas</option>
							<option value="damage">Más daño hecho</option>
						</select>
					</label>
				</div>
			)}

			<div
				className={styles.historySection}
				ref={historyTopRef}
				tabIndex={-1}
				aria-labelledby="game-history-title"
				role="group"
			>
				{filteredGames.length === 0 ? (
					<div className={styles.emptyHistory} role="status" aria-live="polite">
						<p>
							{games.length === 0
								? "Todavía no hay partidas registradas."
								: "Ninguna partida coincide con los filtros."}
						</p>
						{games.length === 0 && !notMyProfile && (
							<Link to="/rooms" className="ar-btn ar-btn--sm">
								Buscar una sala
							</Link>
						)}
					</div>
				) : (
					<>
						<div className={styles.gameList}>
							<div className={styles.tableHeader} aria-hidden="true">
								<span>FECHA</span>
								<span>RESULTADO</span>
								<span>ROL ASIGNADO</span>
								<span className={styles.textRight}>
									RONDAS
								</span>
								<span className={styles.textRight}>
									DETALLES
								</span>
							</div>

							<ul aria-label="Registros de partidas">
								{visibleGames.map((game) => (
									<GameHistoryRow
										key={game.id}
										game={game}
										user={user}
										isExpanded={expandedGameId === game.id}
										onToggle={toggleExpand}
									/>
								))}
							</ul>
						</div>

						<GameHistoryPagination
							currentPage={currentPage}
							totalPages={totalPages}
							showingStart={showingStart}
							showingEnd={showingEnd}
							totalItems={filteredGames.length}
							onPageChange={handlePageChange}
						/>
					</>
				)}
			</div>
		</section>
	);
}
