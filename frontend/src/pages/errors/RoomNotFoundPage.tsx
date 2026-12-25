import ErrorLayout from "../../layouts/ErrorLayout.tsx";
import { t } from "../../i18n/index.ts";

export default function RoomNotFoundPage() {
	return (
		<ErrorLayout
			title={t("common:roomNotFoundPage.salaNoEncontrada")}
			code="404"
			stamp={t("common:roomNotFoundPage.noConsta")}
			note={t("common:roomNotFoundPage.hueleACafe")}
			description={t("common:roomNotFoundPage.noSeHaPodidoAccederA")}
			subtitle={t("common:roomNotFoundPage.esPosibleQueLaPartidaHaya")}
			buttonText={t("common:roomNotFoundPage.volverABuscarSala")}
			returnPath="/rooms"
		/>
	);
}
