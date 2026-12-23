// src/components/profile/GuestProfileView.tsx
// Accesibilidad comprobada: SI

import { FaPen } from "react-icons/fa";
import { useAuthStore } from "../../store/auth/useAuthStore.ts";
import { Character } from "../character/Character.tsx";
import { EditCharacterButton } from "../character/EditCharacterButton.tsx";
import styles from "./GuestViews.module.css";

interface GuestProfileViewProps {
	onLogout: () => void;
}

export default function GuestProfileView({ onLogout }: GuestProfileViewProps) {
	const { user, look } = useAuthStore();

	return (
		<main
			className={styles.wrapper}
			role="region"
			aria-labelledby="guest-profile-title"
			aria-describedby="guest-profile-desc"
		>
			<div className={styles.photo}>
				<Character look={look} />
			</div>

			<h1 id="guest-profile-title" className={styles.title}>
				{user}
			</h1>

			<p id="guest-profile-desc" className={styles.subtitle}>
				Acceso temporal — Sin perfil permanente
			</p>

			<EditCharacterButton className={`ar-btn ar-btn--sm ${styles.edit}`}>
				<FaPen aria-hidden="true" /> Editar personaje
			</EditCharacterButton>

			<div className={styles.message}>
				Estás en modo invitado. Tu sesión es temporal y no se registra
				historial de partidas ni estadísticas. Para obtener un perfil
				permanente, regístrate con una cuenta.
			</div>

			<div
				className={styles.warning}
				role="alert"
				aria-live="assertive"
				aria-atomic="true"
			>
				<strong>Aviso:</strong> Las cuentas de invitado y todos sus datos
				asociados son eliminados automáticamente{" "}
				<strong>al día siguiente</strong> de su creación.
			</div>

			<div className={styles.actions}>
				<button
					className={styles.logoutBtn}
					onClick={onLogout}
					type="button"
					aria-label="Cerrar sesión - eliminar cuenta de invitado"
				>
					[ CERRAR SESIÓN ]
				</button>
			</div>
		</main>
	);
}
