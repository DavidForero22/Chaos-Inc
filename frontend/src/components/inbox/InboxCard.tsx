// src/components/inbox/InboxCard.tsx
// Aviso de una invitación o de una solicitud de amistad: una tarjeta que cae desde arriba y suena.
// Si hay varias, salen de una en una. Al irse sola, lo que avisaba queda en el buzón.

import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAchievementNotificationStore } from "../../store/ui/useAchievementNotificationStore";
import { useInboxStore, type InboxCard as Card } from "../../store/inbox/useInboxStore";
import { levelFromXp } from "../../utils/experience";
import { playAlert } from "../../utils/playAlert";
import { frameOf, Photo } from "../character/Photo";
import styles from "./InboxCard.module.css";
import { t } from "../../i18n";

/** Lo que se queda cada tarjeta: menos si hay más esperando. La barra de abajo lo cuenta */
const LAST_MS = 14000;
const QUEUED_MS = 9000;
/** Lo que tarda en subir; coincide con el CSS */
const EXIT_MS = 250;

/** La que ya ha sonado, por si se quita y se vuelve a poner */
let lastSounded = "";

function describe(card: Card) {
	if (card.kind === "invite") {
		const { from, room_name, players, max_players } = card.invite;
		return {
			head: t("common:inbox.teInvitanAUnaSala"),
			look: from.look,
			title: t("common:inbox.teGuardaUnaSilla", { name: from.name }),
			detail: t("common:inbox.salaYPlazas", { room: room_name, players, max_players }),
			yes: t("common:inbox.entrar"),
			no: t("common:inbox.ahoraNo"),
		};
	}
	const { user } = card.request;
	return {
		head: t("common:inbox.solicitudDeAmistad"),
		look: user.look,
		title: t("common:inbox.quiereSerAmigo", { name: user.username }),
		detail: t("common:inbox.nivel", { level: levelFromXp(user.totalXp ?? 0) }),
		yes: t("common:inbox.aceptar"),
		no: t("common:inbox.masTarde"),
	};
}

function useIsPageHidden() {
	const [isHidden, setIsHidden] = useState(() => document.hidden);
	useEffect(() => {
		const update = () => setIsHidden(document.hidden);
		document.addEventListener("visibilitychange", update);
		return () => document.removeEventListener("visibilitychange", update);
	}, []);
	return isHidden;
}

function AlertCard({ card, waiting }: { card: Card; waiting: number }) {
	const { dropCard, enter, decline, accept } = useInboxStore.getState();
	const navigate = useNavigate();
	const [isHeld, setIsHeld] = useState(false);
	const [isLeaving, setIsLeaving] = useState(false);
	const [isBusy, setIsBusy] = useState(false);
	const isHidden = useIsPageHidden();
	const info = describe(card);

	useEffect(() => {
		if (lastSounded === card.key) return;
		lastSounded = card.key;
		playAlert(card.kind === "invite" ? "invite" : "friendRequest");
	}, [card.key, card.kind]);

	useEffect(() => {
		if (!isLeaving) return;
		const timer = setTimeout(() => dropCard(card.key), EXIT_MS);
		return () => clearTimeout(timer);
	}, [isLeaving, dropCard, card.key]);

	const onYes = async () => {
		setIsBusy(true);
		if (card.kind === "friend") return void accept(card.request.user.id);
		if (await enter(card.invite.room_id)) navigate("/rooms");
		else setIsLeaving(true);
	};

	const onNo = () => {
		if (card.kind === "invite") void decline(card.invite.room_id);
		else setIsLeaving(true);
	};

	return (
		<div
			className={`${styles.card} ${isLeaving ? styles.leaving : ""}`}
			onPointerEnter={(e) => e.pointerType === "mouse" && setIsHeld(true)}
			onPointerLeave={() => setIsHeld(false)}
			onFocus={() => setIsHeld(true)}
			onBlur={() => setIsHeld(false)}
		>
			<p className={`${styles.head} ${card.kind === "friend" ? styles.friend : ""}`}>{info.head}</p>
			<button type="button" className={styles.close} onClick={() => setIsLeaving(true)} aria-label={t("common:inbox.dejarEnElBuzon")} title={t("common:inbox.dejarEnElBuzon")}>
				<span aria-hidden="true">×</span>
			</button>
			<div className={styles.body}>
				<Photo look={info.look} frame="full" className={`${styles.face} ${frameOf(info.look) === "base" ? "" : styles.framed}`} />
				<div>
					<strong>{info.title}</strong>
					<p>{info.detail}</p>
				</div>
			</div>
			<div className={styles.actions}>
				<button type="button" className="ar-btn" onClick={onYes} disabled={isBusy}>{info.yes}</button>
				<button type="button" className="ar-btn ar-btn--sec" onClick={onNo} disabled={isBusy}>{info.no}</button>
			</div>
			{waiting > 0 && <p className={styles.waiting}>{t("common:inbox.yMasEnElBuzon", { count: waiting })}</p>}
			<div
				className={styles.time}
				style={{
					animationDuration: `${waiting > 0 ? QUEUED_MS : LAST_MS}ms`,
					animationPlayState: isHeld || isHidden || isBusy ? "paused" : "running",
				}}
				onAnimationEnd={(e) => {
					e.stopPropagation();
					setIsLeaving(true);
				}}
				aria-hidden="true"
			/>
		</div>
	);
}

export function InboxCard() {
	const card = useInboxStore((s) => s.cards[0]);
	const pending = useInboxStore((s) => s.invites.length + s.requestCount);
	const hasAchievement = useAchievementNotificationStore((s) => s.notifications.length > 0);
	const { pathname } = useLocation();

	// En plena partida no se tapa la mesa: espera a que acabe. Y los logros salen en el mismo sitio, antes
	const shown = pathname.startsWith("/game/") || hasAchievement ? undefined : card;
	const info = shown && describe(shown);

	return (
		<div className={styles.place} role="region" aria-label={t("common:inbox.avisosDelBuzon")}>
			{/* Siempre presente: los lectores de pantalla solo leen los cambios de una región que ya existía */}
			<p className="sr-only" role="status">{info && `${info.head}. ${info.title}. ${info.detail}`}</p>
			{shown && <AlertCard key={shown.key} card={shown} waiting={pending - 1} />}
		</div>
	);
}
