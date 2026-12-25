// src/pages/errors/AccountRequiredPage.tsx
// Perfiles sin haber iniciado sesión. Al entrar con una cuenta, el perfil se carga solo.

import { useState } from "react";
import ErrorLayout from "../../layouts/ErrorLayout.tsx";
import LoginModal from "../../components/ui/Modals/AuthModal/LoginModal.tsx";
import RegisterModal from "../../components/ui/Modals/AuthModal/RegisterModal.tsx";
import { t } from "../../i18n/index.ts";

export default function AccountRequiredPage() {
	const [authView, setAuthView] = useState<"login" | "register" | null>(null);

	return (
		<>
			<ErrorLayout
				title={t("common:accountRequiredPage.identificate")}
				code="401"
				stamp={t("common:accountRequiredPage.sinPerfil")}
				note={t("common:accountRequiredPage.daleAlFrenoMadaleno")}
				description={t("common:accountRequiredPage.debesTenerUnaCuentaActivaPara")}
				subtitle={t("common:accountRequiredPage.noSeasCotillaYCreateUna")}
				buttonText={t("common:accountRequiredPage.crearUnaCuenta")}
				onButtonClick={() => setAuthView("register")}
			/>

			{authView === "login" && (
				<LoginModal
					onClose={() => setAuthView(null)}
					onSwitchToRegister={() => setAuthView("register")}
				/>
			)}
			{authView === "register" && (
				<RegisterModal
					onClose={() => setAuthView(null)}
					onSwitchToLogin={() => setAuthView("login")}
				/>
			)}
		</>
	);
}
