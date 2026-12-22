import { useSearchParams } from "react-router-dom";
import ErrorLayout from "../../layouts/ErrorLayout.tsx";

export default function SocialLinkingErrorPage() {
	const [searchParams] = useSearchParams();
	const error = searchParams.get("error");

	const getErrorMessage = () => {
		switch (error) {
			case "email_taken":
				return "Este correo electrónico ya está registrado en el perfil de otro usuario.";
			case "provider_taken":
				return "Esta credencial de acceso ya está asignada a otro usuario.";
			case "oauth_failed":
				return "El proveedor externo ha rechazado la solicitud. Inténtelo de nuevo.";
			case "email_unverified":
				return "Verifica tu correo en Google o Discord y vuelve a intentarlo.";
			case "account_exists":
				return "Ya existe una cuenta con este correo. Inicia sesión como la primera vez y vincula este método desde tu perfil.";
			case "account_suspended":
				return "Tu cuenta está suspendida. Si crees que es un error, escríbenos desde la sección de contacto.";
			default:
				return "Se ha producido un error inesperado al conectar cuentas.";
		}
	};

	const getErrorCode = () => {
		switch (error) {
			case "email_taken":
				return "AUTH-409";
			case "provider_taken":
				return "AUTH-403";
			case "oauth_failed":
				return "AUTH-502";
			case "email_unverified":
				return "AUTH-401";
			case "account_exists":
				return "AUTH-412";
			case "account_suspended":
				return "AUTH-423";
			default:
				return "SYS-500";
		}
	};

	// Estos errores ocurren sin sesión iniciada: no hay perfil al que volver
	const isSignInError =
		error === "email_unverified" ||
		error === "account_exists" ||
		error === "account_suspended";

	return (
		<ErrorLayout
			title="Fallo de credenciales"
			code={getErrorCode()}
			stamp="Rechazado"
			note="No nos mires así."
			description={getErrorMessage()}
			subtitle="Quizás la culpa no sea nuestra, no nos mires así."
			buttonText={isSignInError ? "Volver al inicio" : "Volver al perfil"}
			returnPath={isSignInError ? "/" : "/profile"}
		/>
	);
}
