// src/pages/info/SecretRoomPage.tsx
// Habitación secreta (logro «Creado por…»). Se entra por el punto gris de «Saber más».

import { useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { announceAchievements } from "../../store/ui/useAchievementNotificationStore";
import styles from "./SecretRoomPage.module.css";
import { t } from "../../i18n";

export default function SecretRoomPage() {
	const id = useAuthStore((s) => s.id);
	const isGuest = useAuthStore((s) => s.isGuest);
	const registered = Boolean(id) && !isGuest;

	useEffect(() => {
		if (!registered) return;
		api
			.post("/me/secret-room", {}, { hideLoader: true } as any)
			.then((res) => announceAchievements(res.data?.newAchievements))
			.catch(() => {}); // La habitación se ve igual; al volver a entrar se reintenta
	}, [registered]);

	return (
		<div className={styles.page}>
			<div className={styles.room}>
				<h1>{t("common:secretRoomPage.creadoPorDavid")}</h1>
				<svg viewBox="0 0 160 60" shapeRendering="crispEdges" aria-hidden="true">
					{/* Llave */}
					<path fill="#ffdf6b" d="M100 24h12v4h20v8h-4v-4h-4v4h-4v-4h-8v4h-12zM104 28v4h4v-4z" fillRule="evenodd" />
					{/* Quien ha entrado */}
					<path fill="#ffdf6b" d="M36 26h8v8h-8z" />
					{/* El punto gris */}
					<path fill="#8b979d" d="M78 29h2v2h-2z" />
				</svg>
			</div>

			<div className={styles.text}>
				<p>{t("common:secretRoomPage.aFinalesDeLosSetentaAtari")}</p>
				<p>{t("common:secretRoomPage.estaEsLaDeChaosResources")}</p>
				{!registered && <p>{t("common:secretRoomPage.paraGuardarElLogroDeEsta")}</p>}
				<Link to="/know-more" className="ar-btn">{t("common:secretRoomPage.salirSinHacerRuido")}</Link>
			</div>
		</div>
	);
}
