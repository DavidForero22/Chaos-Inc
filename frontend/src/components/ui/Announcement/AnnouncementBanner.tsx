// src/components/ui/Announcement/AnnouncementBanner.tsx
// Franja con el aviso de la administración y el modo mantenimiento.

import { useEffect } from "react";
import { FaTimes, FaTools } from "react-icons/fa";
import { useAnnouncementStore } from "../../../store/ui/useAnnouncementStore";
import styles from "./AnnouncementBanner.module.css";
import { t } from "../../../i18n";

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
						<b>{t("common:announcementBanner.mantenimiento")}</b> {data.maintenance.message || t("common:announcementBanner.ahoraMismoNoSePuedenCrear")}
					</p>
				</div>
			)}
			{showAnnouncement && (
				<div className={`${styles.banner} ${a.level === "warning" ? styles.warning : styles.info}`} role="status">
					<p>
						<b>{a.level === "warning" ? t("common:announcementBanner.importante") : t("common:announcementBanner.aviso")}</b> {a.message}
					</p>
					<button type="button" className={styles.close} onClick={() => dismiss(a.id)} aria-label={t("common:announcementBanner.ocultarAviso")}>
						<FaTimes aria-hidden="true" />
					</button>
				</div>
			)}
		</div>
	);
}
