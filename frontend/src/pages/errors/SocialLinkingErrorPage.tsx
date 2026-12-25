import { useSearchParams } from "react-router-dom";
import ErrorLayout from "../../layouts/ErrorLayout.tsx";
import { t } from "../../i18n/index.ts";

export default function SocialLinkingErrorPage() {
	const [searchParams] = useSearchParams();
	const error = searchParams.get("error");

	const getErrorMessage = () => {
		switch (error) {
			case "email_taken":
				return t("common:socialLinkingErrorPage.esteCorreoElectronicoYaEsta");
			case "provider_taken":
				return t("common:socialLinkingErrorPage.estaCredencialDeAccesoYaEsta");
			case "oauth_failed":
				return t("common:socialLinkingErrorPage.elProveedorExternoHaRechazadoLa");
			case "email_unverified":
				return t("common:socialLinkingErrorPage.verificaTuCorreoEnGoogleO");
			case "account_exists":
				return t("common:socialLinkingErrorPage.yaExisteUnaCuentaConEste");
			case "account_suspended":
				return t("common:socialLinkingErrorPage.tuCuentaEstaSuspendidaSiCrees");
			default:
				return t("common:socialLinkingErrorPage.seHaProducidoUnErrorInesperado");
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
			title={t("common:socialLinkingErrorPage.falloDeCredenciales")}
			code={getErrorCode()}
			stamp={t("common:socialLinkingErrorPage.rechazado")}
			note={t("common:socialLinkingErrorPage.noNosMiresAsi")}
			description={getErrorMessage()}
			subtitle={t("common:socialLinkingErrorPage.quizasLaCulpaNoSeaNuestra")}
			buttonText={isSignInError ? t("common:socialLinkingErrorPage.volverAlInicio") : t("common:socialLinkingErrorPage.volverAlPerfil")}
			returnPath={isSignInError ? "/" : "/profile"}
		/>
	);
}
