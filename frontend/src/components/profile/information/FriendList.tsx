// src/components/profile/FriendList.tsx
// Accesibilidad comprobada: SI

import { useLanguage } from "../../../i18n/useLanguage";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IoClose } from "react-icons/io5";
import type { FriendRequest, FriendSummary } from "../../../types/user";
import { useInboxStore } from "../../../store/inbox/useInboxStore";
import { useProfileStore } from "../../../store/profile/useProfileStore";
import { Character } from "../../character/Character";
import { levelFromXp } from "../../../utils/experience";
import styles from "./FriendList.module.css";
import { RichText } from "../../../i18n/RichText.tsx";
import { t } from "../../../i18n";
import { compareText } from "../../../i18n/format.ts";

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
				<p className={styles.requestEmpty}>{t("profile:friendList.noHayNinguna")}</p>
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

	// Las solicitudes que llegan o se contestan en el buzón cambian también aquí
	const inInbox = useInboxStore((s) => s.requests);
	const inInboxBefore = useRef(inInbox);
	useEffect(() => {
		if (notMyProfile || inInboxBefore.current === inInbox) return;
		inInboxBefore.current = inInbox;
		loadFriendRequests();
	}, [inInbox, notMyProfile, loadFriendRequests]);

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

	const language = useLanguage();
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
				? b.level - a.level || compareText(a.friend.username, b.friend.username)
				: sort === "recent"
					? b.index - a.index
					: compareText(a.friend.username, b.friend.username),
		);
		return list;
		// eslint-disable-next-line react-hooks/exhaustive-deps -- los textos se leen al calcularlo
	}, [friends, query, sort, language]);

	const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
	const currentPage = Math.min(page, totalPages - 1);
	const visible = filtered.slice(
		currentPage * PER_PAGE,
		currentPage * PER_PAGE + PER_PAGE,
	);

	return (
		<section aria-labelledby="friends-heading">
			<h2 id="friends-heading" className={styles.title}><RichText text="profile:friendList.amigos" values={{ count: friends.length }} parts={[<span className={styles.count} />]} /></h2>

			{!notMyProfile && friendsFailed && (
				<div className={styles.failed} role="alert">
					<p>{t("profile:friendList.noPodemosCargarTusSolicitudesDe")}</p>
					<button type="button" className={styles.smallBtn} onClick={loadFriendRequests}>{t("profile:friendList.reintentar")}</button>
				</div>
			)}

			{!notMyProfile && !friendsFailed && (
				<div className={styles.requests}>
					<RequestList title={t("profile:friendList.teHanInvitado")} requests={pendingReceived}>
						{(request) => (
							<>
								<button
									type="button"
									className={`${styles.smallBtn} ${styles.smallBtnOk}`}
									onClick={() => acceptRequest(request.user.id)}
								><RichText text="profile:friendList.aceptarA" values={{ username: request.user.username }} parts={[<span className="sr-only" />]} /></button>
								<button
									type="button"
									className={styles.smallBtn}
									onClick={() => rejectRequest(request.user.id)}
								><RichText text="profile:friendList.rechazarA" values={{ username: request.user.username }} parts={[<span className="sr-only" />]} /></button>
							</>
						)}
					</RequestList>
					<RequestList title={t("profile:friendList.enviadas")} requests={pendingSent}>
						{(request) => (
							<button
								type="button"
								className={styles.smallBtn}
								onClick={() => cancelRequest(request.user.id)}
							><RichText text="profile:friendList.cancelarSolicitudA" values={{ username: request.user.username }} parts={[<span className="sr-only" />]} /></button>
						)}
					</RequestList>
				</div>
			)}

			{friends.length === 0 ? (
				<div className={styles.empty}>
					{notMyProfile ? (
						<p>{t("profile:friendList.esteUsuarioAunNoTieneAmigos")}</p>
					) : (
						<>
							<p>{t("profile:friendList.aunNoTienesAmigosEntraEn")}</p>
							<Link to="/leaderboard" className="ar-btn ar-btn--sm">{t("profile:friendList.verJugadores")}</Link>
						</>
					)}
				</div>
			) : (
				<>
					<div className={styles.toolbar}>
						<label className={`${styles.field} ${styles.grow}`}>{t("profile:friendList.buscar")}<input
								type="search"
								value={query}
								placeholder={t("profile:friendList.nombreDelCompanero")}
								onChange={(e) => {
									setQuery(e.target.value);
									setPage(0);
								}}
							/>
						</label>
						<label className={styles.field}>{t("profile:friendList.ordenar")}<select
								value={sort}
								onChange={(e) => {
									setSort(e.target.value as Sort);
									setPage(0);
								}}
							>
								<option value="name">{t("profile:friendList.nombreAZ")}</option>
								<option value="level">{t("profile:friendList.nivelMayor")}</option>
								<option value="recent">{t("profile:friendList.masRecientes")}</option>
							</select>
						</label>
					</div>

					<p className={styles.summary} role="status">
						{query.trim()
							? t("profile:friendList.resultadosPara", { count: filtered.length, query: query.trim() })
							: t("profile:friendList.amigos2", { count: friends.length })}
					</p>

					{visible.length === 0 ? (
						<p className={styles.empty}>{t("profile:friendList.ningunAmigoCoincideConLaBusqueda")}</p>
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
											<small>{t("profile:friendList.nivel", { level })}{removing && " · quitado"}
											</small>
										</span>
										{!notMyProfile &&
											(removing ? (
												<button
													type="button"
													className={styles.undo}
													onClick={() => undoRemoval(friend.id)}
												><RichText text="profile:friendList.deshacerMantenerA" values={{ username: friend.username }} parts={[<span className="sr-only" />]} /></button>
											) : (
												<button
													type="button"
													className={styles.remove}
													onClick={() => scheduleRemoval(friend.id)}
													aria-label={t("profile:friendList.quitarADeAmigos", { username: friend.username })}
													title={t("profile:friendList.quitarDeAmigos")}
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
						<nav className={styles.pagination} aria-label={t("profile:friendList.paginasDeAmigos")}>
							<button
								type="button"
								onClick={() => setPage(currentPage - 1)}
								disabled={currentPage === 0}
							>{t("profile:friendList.anterior")}</button>
							<span>{t("profile:friendList.paginaDe", { currentPage: currentPage + 1, totalPages })}</span>
							<button
								type="button"
								onClick={() => setPage(currentPage + 1)}
								disabled={currentPage >= totalPages - 1}
							>{t("profile:friendList.siguiente")}</button>
						</nav>
					)}
				</>
			)}
		</section>
	);
}
