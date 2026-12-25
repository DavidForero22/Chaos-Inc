// src/components/ui/AchievementNotification.tsx
// Aviso de logro: una carta que cae desde arriba. Si hay varios, salen de uno en uno.
// Accesibilidad comprobada: SI

import { useEffect, useRef, useState } from "react";
import { ACHIEVEMENTS } from "../../data/app/achievements";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { useAchievementNotificationStore } from "../../store/ui/useAchievementNotificationStore";
import { piecesOf } from "../character/pieces";
import styles from "./AchievementNotification.module.css";
import { t } from "../../i18n";
import { formatList } from "../../i18n/format.ts";

/** Lo que se queda cada carta: menos si hay más esperando */
const LAST_MS = 6000;
const QUEUED_MS = 3000;
/** Lo que tarda en subir; coincide con el CSS */
const EXIT_MS = 250;

function useAchievementInfo(achievementId?: string) {
	const isGuest = useAuthStore((s) => s.isGuest);
	if (!achievementId) return null;

	const achievement = ACHIEVEMENTS.find((a) => a.id === achievementId);
	// Los invitados no guardan logros, así que no desbloquean piezas
	const pieces = isGuest ? [] : piecesOf(achievementId);

	return {
		title: achievement?.title ?? achievementId,
		description: achievement?.technicalDescription ?? "",
		image: achievement?.image ?? "/achievements/ach_placeholder.webp",
		reward: pieces.length ? t("common:achievementNotification.nuevasPiezas", { count: pieces.length, pieces: formatList(pieces) }) : "",
	};
}

type Info = NonNullable<ReturnType<typeof useAchievementInfo>>;

function AchievementCard({ info, waiting }: { info: Info; waiting: number }) {
	const next = useAchievementNotificationStore((s) => s.nextAchievementNotification);
	const [isPaused, setIsPaused] = useState(false);
	const [isLeaving, setIsLeaving] = useState(false);
	const shown = useRef(0);
	const total = waiting > 0 ? QUEUED_MS : LAST_MS;

	// Cuenta atrás: se para con el ratón o el foco encima y sigue por donde iba
	useEffect(() => {
		if (isPaused || isLeaving) return;
		const start = performance.now();
		const timer = setTimeout(() => setIsLeaving(true), Math.max(0, total - shown.current));
		return () => {
			clearTimeout(timer);
			shown.current += performance.now() - start;
		};
	}, [isPaused, isLeaving, total]);

	useEffect(() => {
		if (!isLeaving) return;
		const timer = setTimeout(next, EXIT_MS);
		return () => clearTimeout(timer);
	}, [isLeaving, next]);

	return (
		<div
			className={`${styles.card} ${isLeaving ? styles.leaving : ""}`}
			onPointerEnter={(e) => e.pointerType === "mouse" && setIsPaused(true)}
			onPointerLeave={() => setIsPaused(false)}
			onFocus={() => setIsPaused(true)}
			onBlur={() => setIsPaused(false)}
		>
			<p className={styles.head}>{t("common:achievementNotification.logroDesbloqueado")}</p>
			<button type="button" className={styles.close} onClick={() => setIsLeaving(true)} aria-label={t("common:achievementNotification.cerrarAvisoDeLogro")}>
				<span aria-hidden="true">×</span>
			</button>
			<div className={styles.body}>
				<img src={info.image} alt="" />
				<div>
					<strong>{info.title}</strong>
					<p className={styles.description}>{info.description}</p>
					{info.reward && <p className={styles.reward}>{info.reward}</p>}
				</div>
			</div>
			{waiting > 0 && (
				<span className={styles.waiting} aria-hidden="true">
					+{waiting}
				</span>
			)}
		</div>
	);
}

export function AchievementNotification() {
	const notifications = useAchievementNotificationStore((s) => s.notifications);
	const current = notifications[0];
	const info = useAchievementInfo(current?.achievementId);

	return (
		<div className={styles.place} role="region" aria-label={t("common:achievementNotification.notificacionesDeLogros")}>
			{/* Siempre presente: los lectores de pantalla solo leen los cambios de una región que ya existía */}
			<p className="sr-only" role="status">
				{info && t("common:achievementNotification.logroDesbloqueado2", { title: info.title, description: info.description, reward: info.reward })}
			</p>
			{info && <AchievementCard key={current.id} info={info} waiting={notifications.length - 1} />}
		</div>
	);
}
