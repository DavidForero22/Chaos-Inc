import ErrorLayout from "../../layouts/ErrorLayout.tsx";
import { t } from "../../i18n/index.ts";

export default function PageNotFoundPage() {
	return (
		<ErrorLayout
			title={t("common:pageNotFoundPage.paginaNoEncontrada")}
			code="404"
			stamp={t("common:pageNotFoundPage.noConsta")}
			note={t("common:pageNotFoundPage.seguroQueExistia")}
			description={t("common:pageNotFoundPage.noSeHaPodidoAccederA")}
			subtitle={t("common:pageNotFoundPage.esPosibleQueLaPaginaSe")}
			buttonText={t("common:pageNotFoundPage.volverAlInicio")}
			returnPath="/"
		/>
	);
}
