// src/pages/errors/AlreadyInAnotherRoomPage.tsx

import { useLocation } from "react-router-dom";
import ErrorLayout from "../../layouts/ErrorLayout.tsx";

export default function AlreadyInAnotherRoomPage() {
	const location = useLocation();
	const roomId = location.state?.roomId || "desconocida";

	return (
		<ErrorLayout
			title="Ya estás en otra sala"
			code="409"
			stamp="Duplicado"
			note="¿Tienes un gemelo?"
			description={`Ya te encuentras en otra sala o partida en curso (Sala: ${roomId}).`}
			subtitle="¡Decídete en qué sala vas a jugar y deja de hacer tonterías!"
			buttonText="Volver al menú principal"
			returnPath="/"
		/>
	);
}
