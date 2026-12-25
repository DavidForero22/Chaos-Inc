import { Link } from "react-router-dom";
import LegalLayout, { ContactLink } from "./LegalLayout";
import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";

export default function AccessibilityPage() {
	return (
		<LegalLayout title={t("legal:accessibilityPage.accesibilidad")}>
			<h2>{t("legal:accessibilityPage.queSeBusca")}</h2>
			<p>{t("legal:accessibilityPage.queCualquieraPuedaUsarLaWeb")}</p>

			<h2>{t("legal:accessibilityPage.quePuedesHacer")}</h2>
			<ul>
				<li>{t("legal:accessibilityPage.movertePorLaWebYJugar")}</li>
				<li>{t("legal:accessibilityPage.saltarElMenuConElEnlace")}</li>
				<li>{t("legal:accessibilityPage.cerrarLasVentanasOpcionalesConLa")}</li>
				<li>{t("legal:accessibilityPage.reducirLasAnimacionesSeRespetaLa")}</li>
				<li>{t("legal:accessibilityPage.ampliarElTextoOUsarLa")}</li>
				<li>{t("legal:accessibilityPage.ajustarOQuitarElSonidoDesde")}</li>
			</ul>

			<h2>{t("legal:accessibilityPage.quePuedeDarProblemas")}</h2>
			<ul>
				<li><RichText text="legal:accessibilityPage.tiempoLosTurnosYLasRespuestas" parts={[<strong />]} /></li>
				<li><RichText text="legal:accessibilityPage.tableroEnVerticalSePuedeJugar" parts={[<strong />]} /></li>
				<li><RichText text="legal:accessibilityPage.lectoresDePantallaLaWebEsta" parts={[<strong />]} /></li>
			</ul>

			<h2>{t("legal:accessibilityPage.siAlgoNoTeDejaJugar")}</h2>
			<p><RichText text="legal:accessibilityPage.escribePor" parts={[<ContactLink />, <Link to="/how-to-play" />]} /></p>

			<h2>{t("legal:accessibilityPage.comoSeHaComprobado")}</h2>
			<p>{t("legal:accessibilityPage.conUnaRevisionPropiaDel24")}</p>
		</LegalLayout>
	);
}
