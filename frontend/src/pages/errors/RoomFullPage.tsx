// src/pages/errors/RoomFullPage.tsx

import ErrorLayout from "../../layouts/ErrorLayout.tsx";
import { t } from "../../i18n/index.ts";

export default function RoomFullPage() {
	return (
		<ErrorLayout
			title={t("common:roomFullPage.salaCompleta")}
			code="409"
			stamp={t("common:roomFullPage.completo")}
			note={t("common:roomFullPage.cogeNumero")}
			description={t("common:roomFullPage.laSalaALaQueIntentas")}
			subtitle={t("common:roomFullPage.todasLasPlazasEstanOcupadas")}
			buttonText={t("common:roomFullPage.buscarOtraSala")}
			returnPath="/rooms"
		/>
	);
}
