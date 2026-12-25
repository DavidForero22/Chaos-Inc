import { useEffect, useState } from "react";
import { useNotificationStore } from "../../../store/ui/useNotificationStore";
import type { GameNotification } from "../../../store/ui/useNotificationStore";
import { RiSwordFill } from "react-icons/ri";
import { GiTrophyCup, GiHealthNormal } from "react-icons/gi";
import { BsBackpack2Fill } from "react-icons/bs";
import { FaRunning, FaTrash, FaUsers, FaBell } from "react-icons/fa";
import { FaClover } from "react-icons/fa6";
import { IoIosLock } from "react-icons/io";
import { IoHandLeftSharp } from "react-icons/io5";

// Importamos el nuevo CSS
import styles from "./NotificationStack.module.css";
import { t } from "../../../i18n";

const ICON_MAP: Record<string, React.ElementType> = {
	attack: RiSwordFill,
	heal: GiHealthNormal,
	perk: BsBackpack2Fill,
	dodge: FaRunning,
	steal: IoHandLeftSharp,
	block: IoIosLock,
	discard: FaTrash,
	all: FaUsers,
	achievement: GiTrophyCup,
	luck: FaClover,
	default: FaBell,
};

const TONES: Record<string, string> = {
	attack: styles.attack,
	heal: styles.heal,
	luck: styles.heal,
	perk: styles.perk,
	achievement: styles.achievement,
};

// Subcomponente que maneja su propia animación de salida
function NotificationItem({ notif }: { notif: GameNotification }) {
	const [isExiting, setIsExiting] = useState(false);

	useEffect(() => {
		const timer = setTimeout(() => {
			setIsExiting(true);
		}, 3600);

		return () => clearTimeout(timer);
	}, []);

	const Icon = ICON_MAP[notif.iconKey] || ICON_MAP.default;

	return (
		<div
			className={`${styles.note} ${TONES[notif.type] ?? ""} ${
				isExiting ? styles.notificationExit : styles.notificationEnter
			}`}
			role="status"
			aria-live="polite"
			aria-atomic="true"
		>
			<Icon size={18} aria-hidden="true" />
			<p>{notif.message}</p>
		</div>
	);
}

export function NotificationStack() {
	const notifications = useNotificationStore((state) => state.notifications);

	return (
		<div
			className={styles.stack}
			role="region"
			aria-label={t("game:notificationStack.notificacionesDelJuego")}
		>
			{notifications.map((notif) => (
				<NotificationItem key={notif.id} notif={notif} />
			))}
		</div>
	);
}
