// src/pages/errors/UserNotFoundPage.tsx

import ErrorLayout from "../../layouts/ErrorLayout.tsx";
import { t } from "../../i18n/index.ts";

export default function UserNotFoundPage() {
	return (
		<ErrorLayout
			title={t("common:userNotFoundPage.usuarioNoEncontrado")}
			code="404"
			stamp={t("common:userNotFoundPage.baja")}
			note={t("common:userNotFoundPage.niEnNomina")}
			description={t("common:userNotFoundPage.noSeHaPodidoAccederAl")}
			subtitle={t("common:userNotFoundPage.esPosibleQueElPerfilHaya")}
			buttonText={t("common:userNotFoundPage.volverAlMenuPrincipal")}
			returnPath="/"
		/>
	);
}
