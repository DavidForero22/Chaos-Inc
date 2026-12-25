// src/components/profile/FriendList.tsx
// Accesibilidad comprobada: SI

import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IoClose } from "react-icons/io5";
import type { FriendRequest, FriendSummary } from "../../../types/user";
import { useProfileStore } from "../../../store/profile/useProfileStore";
import { Character } from "../../character/Character";
import { levelFromXp } from "../../../utils/experience";
import styles from "./FriendList.module.css";

const PER_PAGE = 8;
const UNDO_MS = 5000;

type Sort = "name" | "level" | "recent";

interface FriendListProps {
	friends?: FriendSummary[];
}

function Avatar({ user, size }: { user: FriendSummary; size?: "sm" }) {
	return (
		<span className={`${styles.avatar} ${size === "sm" ? styles.avatarSm : ""}`}>
			<Character look={user.look} />
		</span>
	);
}

function RequestList({
	title,
	requests,
	children,
}: {
	title: string;
	requests: FriendRequest[];
	children: (request: FriendRequest) => React.ReactNode;
}) {
	return (
		<section className={styles.requestBox} aria-label={title}>
			<h3 className={styles.requestTitle}>
				{title} ({requests.length})
			</h3>
			{requests.length === 0 ? (
				<p className={styles.requestEmpty}>No hay ninguna.</p>
			) : (
				<ul className={styles.requestList}>
					{requests.map((request) => (
						<li key={request.id} className={styles.request}>
							<Avatar user={request.user} size="sm" />
							<Link to={`/profile/${request.user.id}`} className={styles.name}>
								{request.user.username}
							</Link>
							<span className={styles.requestActions}>{children(request)}</span>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}

export default function FriendList({ friends = [] }: FriendListProps) {
	const notMyProfile = useProfileStore((s) => s.notMyProfile);
	const pendingReceived = useProfileStore((s) => s.pendingReceived);
	const pendingSent = useProfileStore((s) => s.pendingSent);
	const friendsFailed = useProfileStore((s) => s.friendsFailed);
	const loadFriendRequests = useProfileStore((s) => s.loadFriendRequests);
	const acceptRequest = useProfileStore((s) => s.acceptRequest);
	const rejectRequest = useProfileStore((s) => s.rejectRequest);
	const cancelRequest = useProfileStore((s) => s.cancelRequest);
	const removeFriend = useProfileStore((s) => s.removeFriend);

	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<Sort>("name");
	const [page, setPage] = useState(0);

	// Quitar amigo con margen para deshacer: la petición sale a los 5 s
	const [pendingRemoval, setPendingRemoval] = useState<number[]>([]);
	const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
	const removeRef = useRef(removeFriend);
	removeRef.current = removeFriend;

	useEffect(() => {
		const pending = timers.current;
		return () => {
			// Si se sale del perfil antes de tiempo, se completa lo pedido
			pending.forEach((timer, id) => {
				clearTimeout(timer);
				removeRef.current(id);
			});
			pending.clear();
		};
	}, []);

	const scheduleRemoval = (id: number) => {
		setPendingRemoval((list) => [...list, id]);
		timers.current.set(
			id,
			setTimeout(() => {
				timers.current.delete(id);
				removeRef.current(id);
			}, UNDO_MS),
		);
	};

	const undoRemoval = (id: number) => {
		clearTimeout(timers.current.get(id));
		timers.current.delete(id);
		setPendingRemoval((list) => list.filter((x) => x !== id));
	};

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		// El orden en que llegan se toma como «más antiguos primero»
		const list = friends
			.map((friend, index) => ({
				friend,
				index,
				level: levelFromXp(friend.totalXp ?? 0),
			}))
			.filter(({ friend }) => friend.username.toLowerCase().includes(q));
		list.sort((a, b) =>
			sort === "level"
				? b.level - a.level || a.friend.username.localeCompare(b.friend.username)
				: sort === "recent"
					? b.index - a.index
					: a.friend.username.localeCompare(b.friend.username, "es"),
		);
		return list;
	}, [friends, query, sort]);

	const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
	const currentPage = Math.min(page, totalPages - 1);
	const visible = filtered.slice(
		currentPage * PER_PAGE,
		currentPage * PER_PAGE + PER_PAGE,
	);

	return (
		<section aria-labelledby="friends-heading">
			<h2 id="friends-heading" className={styles.title}>
				Amigos <span className={styles.count}>{friends.length}</span>
			</h2>

			{!notMyProfile && friendsFailed && (
				<div className={styles.failed} role="alert">
					<p>No podemos cargar tus solicitudes de amistad.</p>
					<button type="button" className={styles.smallBtn} onClick={loadFriendRequests}>
						Reintentar
					</button>
				</div>
			)}

			{!notMyProfile && !friendsFailed && (
				<div className={styles.requests}>
					<RequestList title="Te han invitado" requests={pendingReceived}>
						{(request) => (
							<>
								<button
									type="button"
									className={`${styles.smallBtn} ${styles.smallBtnOk}`}
									onClick={() => acceptRequest(request.user.id)}
								>
									Aceptar<span className="sr-only"> a {request.user.username}</span>
								</button>
								<button
									type="button"
									className={styles.smallBtn}
									onClick={() => rejectRequest(request.user.id)}
								>
									Rechazar
									<span className="sr-only"> a {request.user.username}</span>
								</button>
							</>
						)}
					</RequestList>
					<RequestList title="Enviadas" requests={pendingSent}>
						{(request) => (
							<button
								type="button"
								className={styles.smallBtn}
								onClick={() => cancelRequest(request.user.id)}
							>
								Cancelar
								<span className="sr-only"> solicitud a {request.user.username}</span>
							</button>
						)}
					</RequestList>
				</div>
			)}

			{friends.length === 0 ? (
				<div className={styles.empty}>
					{notMyProfile ? (
						<p>Este usuario aún no tiene amigos.</p>
					) : (
						<>
							<p>Aún no tienes amigos. Entra en el perfil de otro jugador para enviarle una solicitud.</p>
							<Link to="/leaderboard" className="ar-btn ar-btn--sm">
								Ver jugadores
							</Link>
						</>
					)}
				</div>
			) : (
				<>
					<div className={styles.toolbar}>
						<label className={`${styles.field} ${styles.grow}`}>
							Buscar
							<input
								type="search"
								value={query}
								placeholder="Nombre del compañero"
								onChange={(e) => {
									setQuery(e.target.value);
									setPage(0);
								}}
							/>
						</label>
						<label className={styles.field}>
							Ordenar
							<select
								value={sort}
								onChange={(e) => {
									setSort(e.target.value as Sort);
									setPage(0);
								}}
							>
								<option value="name">Nombre (A-Z)</option>
								<option value="level">Nivel (mayor)</option>
								<option value="recent">Más recientes</option>
							</select>
						</label>
					</div>

					<p className={styles.summary} role="status">
						{query.trim()
							? `${filtered.length} resultados para «${query.trim()}»`
							: `${friends.length} amigos`}
					</p>

					{visible.length === 0 ? (
						<p className={styles.empty}>Ningún amigo coincide con la búsqueda.</p>
					) : (
						<ul className={styles.list}>
							{visible.map(({ friend, level }) => {
								const removing = pendingRemoval.includes(friend.id);
								return (
									<li
										key={friend.id}
										className={`${styles.friend} ${removing ? styles.removing : ""}`}
									>
										<Avatar user={friend} />
										<span className={styles.info}>
											<Link to={`/profile/${friend.id}`} className={styles.name}>
												{friend.username}
											</Link>
											<small>
												Nivel {level}
												{removing && " · quitado"}
											</small>
										</span>
										{!notMyProfile &&
											(removing ? (
												<button
													type="button"
													className={styles.undo}
													onClick={() => undoRemoval(friend.id)}
												>
													Deshacer
													<span className="sr-only">: mantener a {friend.username}</span>
												</button>
											) : (
												<button
													type="button"
													className={styles.remove}
													onClick={() => scheduleRemoval(friend.id)}
													aria-label={`Quitar a ${friend.username} de amigos`}
													title="Quitar de amigos"
												>
													<IoClose aria-hidden="true" />
												</button>
											))}
									</li>
								);
							})}
						</ul>
					)}

					{totalPages > 1 && (
						<nav className={styles.pagination} aria-label="Páginas de amigos">
							<button
								type="button"
								onClick={() => setPage(currentPage - 1)}
								disabled={currentPage === 0}
							>
								← Anterior
							</button>
							<span>
								Página {currentPage + 1} de {totalPages}
							</span>
							<button
								type="button"
								onClick={() => setPage(currentPage + 1)}
								disabled={currentPage >= totalPages - 1}
							>
								Siguiente →
							</button>
						</nav>
					)}
				</>
			)}
		</section>
	);
}
