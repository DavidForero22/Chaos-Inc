// src/components/inbox/InboxTab.tsx
// La pestaña «Buzón» del menú, con lo que queda por contestar. Se ve también con el menú plegado.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { FaEnvelope } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { useInboxStore } from "../../store/inbox/useInboxStore";
import type { CharacterLook } from "../character/pieces";
import { levelFromXp } from "../../utils/experience";
import { Character } from "../character/Character";
import navbar from "../ui/Navbar/Navbar.module.css";
import styles from "./InboxTab.module.css";
import { t } from "../../i18n";

function timeAgo(at: number) {
	const minutes = Math.max(0, Math.floor((Date.now() / 1000 - at) / 60));
	if (minutes < 1) return t("common:inbox.ahora");
	if (minutes < 60) return t("common:inbox.haceMinutos", { minutes });
	return t("common:inbox.haceHoras", { count: Math.floor(minutes / 60) });
}

interface ItemProps {
	look: CharacterLook;
	name: string;
	children: ReactNode;
	yes: string;
	yesLabel: string;
	noLabel: string;
	disabled?: boolean;
	onYes: () => void;
	onNo: () => void;
}

function Item({ look, name, children, yes, yesLabel, noLabel, disabled, onYes, onNo }: ItemProps) {
	return (
		<li className={styles.item}>
			<span className={styles.face}>
				<Character look={look} />
			</span>
			<div className={styles.text}>
				<strong>{name}</strong>
				{children}
			</div>
			<button type="button" className="ar-btn ar-btn--sm" aria-label={yesLabel} onClick={onYes} disabled={disabled}>{yes}</button>
			<button type="button" className={styles.no} aria-label={noLabel} title={noLabel} onClick={onNo}>
				<span aria-hidden="true">×</span>
			</button>
		</li>
	);
}

function Panel({ onClose }: { onClose: () => void }) {
	const { invites, requests, requestCount, enter, decline, accept, reject } = useInboxStore();
	const myId = useAuthStore((s) => s.id);
	const navigate = useNavigate();
	const [isEntering, setIsEntering] = useState(false);

	const onEnter = async (roomId: string) => {
		setIsEntering(true);
		const isInside = await enter(roomId);
		setIsEntering(false);
		if (!isInside) return;
		onClose();
		navigate("/rooms");
	};

	if (!invites.length && !requests.length) {
		return (
			<div className={styles.empty}>
				<strong>{t("common:inbox.noTienesNadaPendiente")}</strong>
				<p>{t("common:inbox.aquiLlegan")}</p>
			</div>
		);
	}

	return (
		<>
			{invites.length > 0 && (
				<section aria-labelledby="buzon-invitaciones">
					<h2 id="buzon-invitaciones">{t("common:inbox.invitaciones")}</h2>
					<ul>
						{invites.map(({ room_id, room_name, players, max_players, is_full, from, at }) => (
							<Item
								key={room_id}
								look={from.look}
								name={from.name}
								yes={t("common:inbox.entrar")}
								yesLabel={t("common:inbox.entrarEn", { room: room_name })}
								noLabel={t("common:inbox.descartarLaDe", { name: from.name })}
								disabled={is_full || isEntering}
								onYes={() => onEnter(room_id)}
								onNo={() => decline(room_id)}
							>
								<p>{room_name}</p>
								<p>{is_full ? t("common:inbox.llena") : t("common:inbox.plazasYCuando", { players, max_players, ago: timeAgo(at) })}</p>
							</Item>
						))}
					</ul>
					<p className={styles.hint}>{t("common:inbox.seBorranSolas")}</p>
				</section>
			)}

			{requests.length > 0 && (
				<section aria-labelledby="buzon-amistad">
					<h2 id="buzon-amistad">{t("common:inbox.solicitudesDeAmistad")}</h2>
					<ul>
						{requests.map(({ id, user }) => (
							<Item
								key={id}
								look={user.look}
								name={user.username}
								yes={t("common:inbox.aceptar")}
								yesLabel={t("common:inbox.aceptarA", { name: user.username })}
								noLabel={t("common:inbox.rechazarA", { name: user.username })}
								onYes={() => accept(user.id)}
								onNo={() => reject(user.id)}
							>
								<p>{t("common:inbox.nivel", { level: levelFromXp(user.totalXp ?? 0) })}</p>
							</Item>
						))}
					</ul>
					{requestCount > requests.length && (
						<Link to={`/profile/${myId}`} className={styles.all} onClick={onClose}>
							{t("common:inbox.verLasEnTuPerfil", { count: requestCount })}
						</Link>
					)}
				</section>
			)}
		</>
	);
}

export function InboxTab() {
	const hasAccount = useAuthStore((s) => !!s.user && !s.isGuest);
	const count = useInboxStore((s) => s.invites.length + s.requestCount);
	const [isOpen, setIsOpen] = useState(false);
	const boxRef = useRef<HTMLDivElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const panelId = useId();

	useEffect(() => {
		if (!isOpen) return;

		const onPointerDown = (e: PointerEvent) => {
			if (!boxRef.current?.contains(e.target as Node)) setIsOpen(false);
		};
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key !== "Escape") return;
			setIsOpen(false);
			buttonRef.current?.focus();
		};
		document.addEventListener("pointerdown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("pointerdown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [isOpen]);

	// Los invitados no tienen amigos: nada les puede llegar
	if (!hasAccount) return null;

	const toggle = () => {
		if (!isOpen) {
			// Dentro está ya todo lo que avisaban las tarjetas
			useInboxStore.setState({ cards: [] });
			// Las plazas de cada sala han podido cambiar desde que llegó el aviso
			void useInboxStore.getState().load();
		}
		setIsOpen(!isOpen);
	};

	return (
		<div ref={boxRef} className={styles.box}>
			<button
				ref={buttonRef}
				type="button"
				className={`${navbar.bookmark} ${navbar.tabInbox} ${isOpen ? navbar.bookmarkActive : ""}`}
				onClick={toggle}
				aria-expanded={isOpen}
				aria-controls={panelId}
				aria-label={count ? t("common:inbox.buzonConPendientes", { count }) : t("common:inbox.buzon")}
			>
				<span className={navbar.label}>
					<FaEnvelope aria-hidden="true" />
					<span className={styles.word}>{t("common:inbox.buzon")}</span>
					{count > 0 && <span className={styles.count}>{count > 99 ? "99+" : count}</span>}
				</span>
			</button>
			<div id={panelId} className={styles.panel} role="group" aria-label={t("common:inbox.buzon")} hidden={!isOpen}>
				{isOpen && <Panel onClose={() => setIsOpen(false)} />}
			</div>
		</div>
	);
}
