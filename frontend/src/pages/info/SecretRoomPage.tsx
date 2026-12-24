// src/pages/info/SecretRoomPage.tsx
// Habitación secreta (logro «Creado por…»). Se entra por el punto gris de «Saber más».

import { useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import { useAuthStore } from "../../store/auth/useAuthStore";
import { announceAchievements } from "../../store/ui/useAchievementNotificationStore";
import styles from "./SecretRoomPage.module.css";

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
				<h1>Creado por David</h1>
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
				<p>
					A finales de los setenta, Atari no firmaba los juegos con el nombre de quien los hacía. Warren Robinett
					escondió el suyo en una habitación de «Adventure» a la que solo se llegaba con un punto gris.
				</p>
				<p>Esta es la de Chaos Resources. No se lo cuentes a nadie de la oficina.</p>
				{!registered && <p>Para guardar el logro de esta habitación necesitas entrar con una cuenta registrada.</p>}
				<Link to="/know-more" className="ar-btn">
					Salir sin hacer ruido
				</Link>
			</div>
		</div>
	);
}
