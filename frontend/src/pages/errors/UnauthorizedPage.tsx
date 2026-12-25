import ErrorLayout from "../../layouts/ErrorLayout.tsx";
import { t } from "../../i18n/index.ts";

export default function UnauthorizedPage() {
	return (
		<ErrorLayout
			title={t("common:unauthorizedPage.accesoDenegado")}
			code="403"
			stamp={t("common:unauthorizedPage.denegado")}
			note={t("common:unauthorizedPage.confidencial")}
			description={t("common:unauthorizedPage.noTienesPermisosParaAccederA")}
			subtitle={t("common:unauthorizedPage.noTePreocupesAquiSoloHay")}
			buttonText={t("common:unauthorizedPage.volverAlMenuPrincipal")}
			returnPath="/"
		/>
	);
}
