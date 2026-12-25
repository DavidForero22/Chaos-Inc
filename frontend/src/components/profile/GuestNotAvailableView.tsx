// src/components/profile/GuestNotAvailableView.tsx
// Accesibilidad comprobada: SI

import styles from "./GuestViews.module.css";
import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";

interface GuestNotAvailableViewProps {
	username: string;
}

export default function GuestNotAvailableView({
	username,
}: GuestNotAvailableViewProps) {
	return (
		<div
			className={styles.wrapper}
			role="alert"
			aria-live="assertive"
			aria-label={t("profile:guestNotAvailableView.perfilNoDisponible")}
		>
			<div className={styles.icon} aria-hidden="true">
				⚠
			</div>

			<h1 className={styles.title}>{username}</h1>

			<p className={styles.subtitle}>{t("profile:guestNotAvailableView.perfilNoDisponibleCuentaDe")}</p>

			<div className={styles.message}><RichText text="profile:guestNotAvailableView.elUsuarioEsUnaCuentaDe" values={{ username }} parts={[<strong />]} /></div>

			<div className={styles.description}>{t("profile:guestNotAvailableView.lasCuentasDeInvitadoNoDisponen")}</div>
		</div>
	);
}
