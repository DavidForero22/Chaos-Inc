// src/pages/errors/AccountRequiredPage.tsx
// Perfiles sin haber iniciado sesión. Al entrar con una cuenta, el perfil se carga solo.

import { useState } from "react";
import ErrorLayout from "../../layouts/ErrorLayout.tsx";
import LoginModal from "../../components/ui/Modals/AuthModal/LoginModal.tsx";
import RegisterModal from "../../components/ui/Modals/AuthModal/RegisterModal.tsx";

export default function AccountRequiredPage() {
	const [authView, setAuthView] = useState<"login" | "register" | null>(null);

	return (
		<>
			<ErrorLayout
				title="Identifícate"
				code="401"
				stamp="Sin perfil"
				note="Dale al freno, madaleno"
				description="Debes tener una cuenta activa para consultar perfiles."
				subtitle="¡No seas cotilla y créate una cuenta!"
				buttonText="Crear una cuenta"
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
