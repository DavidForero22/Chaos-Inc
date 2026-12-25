// src/components/profile/GuestProfileView.tsx
// Accesibilidad comprobada: SI

import { FaPen } from "react-icons/fa";
import { useAuthStore } from "../../store/auth/useAuthStore.ts";
import { Character } from "../character/Character.tsx";
import { EditCharacterButton } from "../character/EditCharacterButton.tsx";
import styles from "./GuestViews.module.css";
import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n/index.ts";

interface GuestProfileViewProps {
	onLogout: () => void;
}

export default function GuestProfileView({ onLogout }: GuestProfileViewProps) {
	const { user, look } = useAuthStore();

	return (
		<div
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

			<p id="guest-profile-desc" className={styles.subtitle}>{t("profile:guestProfileView.accesoTemporalSinPerfil")}</p>

			<EditCharacterButton className={`ar-btn ar-btn--sm ${styles.edit}`}>
				<FaPen aria-hidden="true" />{" "}{t("profile:guestProfileView.editarPersonaje")}</EditCharacterButton>

			<div className={styles.message}>{t("profile:guestProfileView.estasEnModoInvitadoTuSesion")}</div>

			<div
				className={styles.warning}
				role="alert"
				aria-live="assertive"
				aria-atomic="true"
			><RichText text="profile:guestProfileView.avisoLasCuentasDeInvitadoY" parts={[<strong />, <strong />]} /></div>

			<div className={styles.actions}>
				<button
					className={styles.logoutBtn}
					onClick={onLogout}
					type="button"
					aria-label={t("profile:guestProfileView.cerrarSesionEliminarCuentaDe")}
				>{t("profile:guestProfileView.cerrarSesion")}</button>
			</div>
		</div>
	);
}
