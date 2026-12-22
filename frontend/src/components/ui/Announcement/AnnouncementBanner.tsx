// src/components/ui/Announcement/AnnouncementBanner.tsx
// Franja con el aviso de la administración y el modo mantenimiento.

import { useEffect } from "react";
import { FaTimes, FaTools } from "react-icons/fa";
import { useAnnouncementStore } from "../../../store/ui/useAnnouncementStore";
import styles from "./AnnouncementBanner.module.css";

export default function AnnouncementBanner() {
	const { data, dismissedId, refresh, dismiss } = useAnnouncementStore();

	// Se consulta al cargar y cada 2 minutos (con la pestaña visible)
	useEffect(() => {
		refresh();
		const id = window.setInterval(() => {
			if (!document.hidden) refresh();
		}, 120000);
		return () => window.clearInterval(id);
	}, [refresh]);

	if (!data) return null;
	const a = data.announcement;
	const showAnnouncement = a && a.id !== dismissedId;

	if (!data.maintenance.enabled && !showAnnouncement) return null;

	return (
		<div className={styles.wrap}>
			{data.maintenance.enabled && (
				<div className={`${styles.banner} ${styles.maintenance}`} role="status">
					<FaTools aria-hidden="true" className={styles.icon} />
					<p>
						<b>Mantenimiento.</b> {data.maintenance.message || "Ahora mismo no se pueden crear salas ni unirse a ellas. Volvemos enseguida."}
					</p>
				</div>
			)}
			{showAnnouncement && (
				<div className={`${styles.banner} ${a.level === "warning" ? styles.warning : styles.info}`} role="status">
					<p>
						<b>{a.level === "warning" ? "Importante." : "Aviso."}</b> {a.message}
					</p>
					<button type="button" className={styles.close} onClick={() => dismiss(a.id)} aria-label="Ocultar aviso">
						<FaTimes aria-hidden="true" />
					</button>
				</div>
			)}
		</div>
	);
}
