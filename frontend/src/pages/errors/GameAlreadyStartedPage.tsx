// src/pages/errors/GameAlreadyStartedPage.tsx

import ErrorLayout from "../../layouts/ErrorLayout.tsx";
import { t } from "../../i18n/index.ts";

export default function GameAlreadyStartedPage() {
	return (
		<ErrorLayout
			title={t("common:gameAlreadyStartedPage.partidaEnCurso")}
			code="409"
			stamp={t("common:gameAlreadyStartedPage.fueraDePlazo")}
			note={t("common:gameAlreadyStartedPage.llegasTarde")}
			description={t("common:gameAlreadyStartedPage.laPartidaYaHaComenzadoY")}
			subtitle={t("common:gameAlreadyStartedPage.quienSeFueASevillaPerdio")}
			buttonText={t("common:gameAlreadyStartedPage.buscarOtraSala")}
			returnPath="/rooms"
		/>
	);
}
