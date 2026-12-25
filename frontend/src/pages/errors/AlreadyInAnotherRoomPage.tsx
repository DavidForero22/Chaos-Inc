// src/pages/errors/AlreadyInAnotherRoomPage.tsx

import { useLocation } from "react-router-dom";
import ErrorLayout from "../../layouts/ErrorLayout.tsx";
import { t } from "../../i18n/index.ts";

export default function AlreadyInAnotherRoomPage() {
	const location = useLocation();
	const roomId = location.state?.roomId as string | undefined;

	return (
		<ErrorLayout
			title={t("common:alreadyInAnotherRoomPage.yaEstasEnOtraSala")}
			code="409"
			stamp={t("common:alreadyInAnotherRoomPage.duplicado")}
			note={t("common:alreadyInAnotherRoomPage.tienesUnGemelo")}
			description={
				roomId
					? t("common:alreadyInAnotherRoomPage.yaTeEncuentrasEnOtraSala", { roomId })
					: t("common:alreadyInAnotherRoomPage.yaTeEncuentrasSinCodigo")
			}
			subtitle={t("common:alreadyInAnotherRoomPage.decideteEnQueSalaVasA")}
			buttonText={t("common:alreadyInAnotherRoomPage.volverAlMenuPrincipal")}
			returnPath="/"
		/>
	);
}
