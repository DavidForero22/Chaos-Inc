// src/components/profile/information/AccountPanel.tsx
// Pestaña «Cuenta» (solo perfil propio): cuentas vinculadas y trámites.

import { useAuthStore } from "../../../store/auth/useAuthStore";
import { useProfileStore } from "../../../store/profile/useProfileStore";
import ProfileActions from "./ProfileActions";
import styles from "./ProfileActions.module.css";
import { t } from "../../../i18n";

const PROVIDERS = [
	{ id: "google", get label() { return t("profile:accountPanel.google_label"); } },
	{ id: "discord", get label() { return t("profile:accountPanel.discord_label"); } },
] as const;

export default function AccountPanel() {
	const userRecord = useProfileStore((s) => s.userRecord);
	const handleProviderClick = useProfileStore((s) => s.handleProviderClick);
	const onLogout = useProfileStore((s) => s.onLogout);
	const onDeleteAccount = useProfileStore((s) => s.onDeleteAccount);
	const onUpdateProfile = useProfileStore((s) => s.onUpdateProfile);
	const { socialAccounts: mySocialAccounts } = useAuthStore();

	const linked = userRecord?.socialAccounts || mySocialAccounts || [];
	const isLinked = (provider: string) =>
		linked.some((acc) => acc.provider === provider);

	return (
		<div className={styles.account}>
			<section className={styles.card} aria-labelledby="linked-heading">
				<h2 id="linked-heading" className={styles.cardTitle}>{t("profile:accountPanel.cuentasVinculadas")}</h2>
				<ul className={styles.providers}>
					{PROVIDERS.map(({ id, label }) => {
						const on = isLinked(id);
						return (
							<li key={id} className={styles.provider}>
								<span className={styles.providerName}>{label}</span>
								<span className={on ? styles.stateOn : styles.stateOff}>
									{on ? t("profile:accountPanel.vinculada") : t("profile:accountPanel.sinVincular")}
								</span>
								<button
									type="button"
									className={`ar-btn ar-btn--sm ${on ? "ar-btn--sec" : ""}`}
									onClick={() => handleProviderClick(id, on)}
								>
									{on ? t("profile:accountPanel.desvincular") : t("profile:accountPanel.vincular")}
									<span className="sr-only"> {label}</span>
								</button>
							</li>
						);
					})}
				</ul>
			</section>

			{onLogout && onDeleteAccount && onUpdateProfile && (
				<ProfileActions
					user={userRecord}
					onLogout={onLogout}
					onDeleteAccount={onDeleteAccount}
					onUpdateProfile={onUpdateProfile}
				/>
			)}
		</div>
	);
}
