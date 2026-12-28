// src/components/lobby/InviteFriendsDialog.tsx
// La lista de amigos para invitar a la sala: con buscador, los conectados delante y por tandas.

import { useCallback, useEffect, useRef, useState } from "react";
import { FaCheck, FaLink } from "react-icons/fa";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import { useInboxStore } from "../../store/inbox/useInboxStore";
import type { InvitableFriend, PendingInvite } from "../../types/inbox";
import { Character } from "../character/Character";
import { CloseButton, MatchDialog } from "../game/overlays/MatchDialog";
import styles from "./InviteFriendsDialog.module.css";
import { t } from "../../i18n";

const SEARCH_WAIT_MS = 250;
/** Con menos amigos se ven todos de un vistazo */
const SEARCH_FROM = 6;

const STATUS = {
	get online() { return t("rooms:inviteFriends.enLinea"); },
	get in_room() { return t("rooms:inviteFriends.enOtraSala"); },
	get playing() { return t("rooms:inviteFriends.enPartida"); },
	get offline() { return t("rooms:inviteFriends.sinConexion"); },
	get here() { return t("rooms:inviteFriends.yaEstaAqui"); },
};

const messageOf = (error: any, fallback: string): string =>
	error?.response?.data?.error || error?.response?.data?.message || fallback;

function useFriendPages(roomId: string, search: string) {
	const [friends, setFriends] = useState<InvitableFriend[]>([]);
	const [total, setTotal] = useState<number | null>(null);
	const [hasMore, setHasMore] = useState(false);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const page = useRef(0);
	const latest = useRef(0);

	const load = useCallback(
		async (wanted: number) => {
			const mine = ++latest.current;
			setIsLoading(true);
			setError("");
			try {
				const { data } = await api.get(`/rooms/${encodeURIComponent(roomId)}/invites/friends`, {
					params: { search: search || undefined, page: wanted },
					hideLoader: true,
					quietRateLimit: true,
				} as any);
				// Mientras llegaba, la búsqueda ha podido cambiar
				if (!data || mine !== latest.current) return;

				page.current = wanted;
				setTotal(data.total);
				setHasMore(data.has_more);
				// Si alguien se ha conectado entre dos tandas, el orden se mueve y podría salir dos veces
				setFriends((list) => (wanted === 1 ? data.data : [...list, ...data.data.filter((friend: InvitableFriend) => !list.some(({ id }) => id === friend.id))]));
			} catch (e) {
				if (mine === latest.current) setError(messageOf(e, t("rooms:inviteFriends.noHemosPodidoCargar")));
			} finally {
				if (mine === latest.current) setIsLoading(false);
			}
		},
		[roomId, search],
	);

	useEffect(() => void load(1), [load]);

	return { friends, total, hasMore, isLoading, error, more: () => load(page.current + 1), retry: () => load(1) };
}

interface InviteFriendsDialogProps {
	roomId: string;
	pending: PendingInvite[];
	/** Si puedes retirar esa invitación: es tuya o lideras la sala */
	canWithdraw: (invite: PendingInvite) => boolean;
	onInvite: (friendId: string) => Promise<void>;
	onWithdraw: (friendId: string) => Promise<void>;
	onShareLink: () => void;
	isLinkCopied: boolean;
	onClose: () => void;
}

export function InviteFriendsDialog({ roomId, pending, canWithdraw, onInvite, onWithdraw, onShareLink, isLinkCopied, onClose }: InviteFriendsDialogProps) {
	const [query, setQuery] = useState("");
	const [search, setSearch] = useState("");
	const [busy, setBusy] = useState<string[]>([]);
	const [notice, setNotice] = useState("");
	const declined = useInboxStore((s) => s.declined);
	const { friends, total, hasMore, isLoading, error, more, retry } = useFriendPages(roomId, search);
	const moreRef = useRef<HTMLButtonElement>(null);
	const hasSearch = total !== null && total >= SEARCH_FROM;

	useEffect(() => {
		const timer = setTimeout(() => setSearch(query.trim()), SEARCH_WAIT_MS);
		return () => clearTimeout(timer);
	}, [query]);

	// La tanda siguiente se pide sola al acercarse al final
	useEffect(() => {
		const button = moreRef.current;
		if (!button || !hasMore || isLoading) return;
		const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && button.click(), { rootMargin: "120px" });
		observer.observe(button);
		return () => observer.disconnect();
	}, [hasMore, isLoading, friends.length]);

	const run = async (friend: InvitableFriend, action: (id: string) => Promise<void>) => {
		setNotice("");
		setBusy((list) => [...list, friend.id]);
		try {
			await action(friend.id);
		} catch (e) {
			setNotice(messageOf(e, t("rooms:inviteFriends.noHemosPodidoInvitar", { name: friend.name })));
		} finally {
			setBusy((list) => list.filter((id) => id !== friend.id));
		}
	};

	const renderFriend = (friend: InvitableFriend) => {
		const sent = pending.find(({ id }) => id === friend.id);
		const saidNo = !sent && declined.includes(`${roomId}:${friend.id}`);
		const canInvite = friend.status === "online" || friend.status === "offline";
		const isBusy = busy.includes(friend.id);

		return (
			<li key={friend.id} className={styles.friend}>
				<span className={styles.face}>
					<Character look={friend.look} />
				</span>
				<div className={styles.who}>
					<strong>{friend.name}</strong>
					<span className={styles.status} data-status={friend.status}>
						{saidNo ? t("rooms:inviteFriends.ahoraNoPuede") : STATUS[friend.status]}
					</span>
				</div>
				{sent ? (
					canWithdraw(sent) ? (
						<button
							type="button"
							className={`ar-btn ar-btn--sm ar-btn--sec ${styles.sent}`}
							aria-label={t("rooms:inviteFriends.retirarLaDe", { name: friend.name })}
							title={t("rooms:inviteFriends.retirarLaDe", { name: friend.name })}
							disabled={isBusy}
							onClick={() => run(friend, onWithdraw)}
						>
							<FaCheck size={12} aria-hidden="true" />{t("rooms:inviteFriends.enviada")}
						</button>
					) : (
						<span className={styles.taken}>{t("rooms:inviteFriends.enviada")}</span>
					)
				) : (
					canInvite && (
						<button
							type="button"
							className="ar-btn ar-btn--sm"
							aria-label={t("rooms:inviteFriends.invitarA", { name: friend.name })}
							disabled={isBusy}
							onClick={() => run(friend, onInvite)}
						>{t("rooms:inviteFriends.invitar")}</button>
					)
				)}
			</li>
		);
	};

	const renderList = () => {
		if (error && friends.length === 0) {
			return (
				<div className={styles.empty} role="alert">
					<p>{error}</p>
					<button type="button" className="ar-btn ar-btn--sm" onClick={retry}>{t("rooms:inviteFriends.reintentar")}</button>
				</div>
			);
		}
		if (total === 0) {
			return (
				<div className={styles.empty}>
					<p>{t("rooms:inviteFriends.aunNoTienesAmigos")}</p>
					<Link to="/leaderboard" className="ar-btn ar-btn--sm ar-btn--sec">{t("rooms:inviteFriends.verJugadores")}</Link>
				</div>
			);
		}
		if (!isLoading && friends.length === 0) {
			return <p className={styles.empty}>{t("rooms:inviteFriends.nadieConEseNombre")}</p>;
		}
		return (
			<>
				<ul className={styles.list} aria-label={t("rooms:inviteFriends.tusAmigos")}>{friends.map(renderFriend)}</ul>
				{hasMore && (
					<button ref={moreRef} type="button" className={styles.more} onClick={more} disabled={isLoading}>
						{isLoading ? t("rooms:inviteFriends.cargando") : t("rooms:inviteFriends.verMas")}
					</button>
				)}
				{total === null && <p className={styles.empty} role="status">{t("rooms:inviteFriends.cargando")}</p>}
			</>
		);
	};

	return (
		<MatchDialog onClose={onClose} labelledBy="invitar-titulo" className={`${styles.sheet} ${hasSearch ? styles.tall : ""}`}>
			<div className={styles.head}>
				<h2 id="invitar-titulo">{t("rooms:inviteFriends.aQuienSientasAqui")}</h2>
				<CloseButton onClick={onClose} />
			</div>

			{hasSearch && (
				<input
					type="search"
					className={styles.search}
					autoComplete="off"
					maxLength={50}
					placeholder={t("rooms:inviteFriends.buscarEntre", { count: total })}
					aria-label={t("rooms:inviteFriends.buscarAmigo")}
					value={query}
					onChange={(e) => setQuery(e.target.value)}
				/>
			)}

			<p className={styles.notice} role="alert">{notice}</p>
			<div className={styles.scroll} aria-busy={isLoading}>{renderList()}</div>

			<div className={styles.foot}>
				<p>{t("rooms:inviteFriends.siNoEstaConectado")}</p>
				<button type="button" className="ar-btn ar-btn--sm ar-btn--sec" onClick={onShareLink}>
					<FaLink aria-hidden="true" />{isLinkCopied ? t("rooms:waitingRoom.enlaceCopiado") : t("rooms:inviteFriends.compartirEnlace")}
				</button>
			</div>
		</MatchDialog>
	);
}
