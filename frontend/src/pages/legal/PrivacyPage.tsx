import { Link } from "react-router-dom";
import { HOSTING, MIN_AGE, OWNER } from "../../data/app/legal";
import LegalLayout, { ContactLink } from "./LegalLayout";
import { RichText, TextLink } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";

export default function PrivacyPage() {
	return (
		<LegalLayout title={t("legal:privacyPage.privacidadYCookies")}>
			<h2>{t("legal:privacyPage.enPocasPalabras")}</h2>
			<p><RichText text="legal:privacyPage.seGuardaLoNecesarioParaQue" values={{ OWNER }} parts={[<strong />, <ContactLink />]} /></p>

			<h2>{t("legal:privacyPage.queDatosSeGuardanYPara")}</h2>
			<ul>
				<li><RichText text="legal:privacyPage.tuCuentaNombreDeUsuarioCorreo" parts={[<strong />]} /></li>
				<li><RichText text="legal:privacyPage.googleODiscordSiEntrasCon" parts={[<strong />]} /></li>
				<li><RichText text="legal:privacyPage.tuActividadEnElJuegoPartidas" parts={[<strong />]} /></li>
				<li><RichText text="legal:privacyPage.moderacionDenunciasEntre" parts={[<strong />]} /></li>
				<li><RichText text="legal:privacyPage.datosTecnicosTuDireccionIpPara" parts={[<strong />]} /></li>
			</ul>
			<p>{t("legal:privacyPage.laCuentaYElJuegoSe")}</p>

			<h2>{t("legal:privacyPage.queVenLosDemas")}</h2>
			<p>{t("legal:privacyPage.tuNombrePersonajeNivelLogros")}</p>

			<h2>{t("legal:privacyPage.cuantoTiempo")}</h2>
			<ul>
				<li><RichText text="legal:privacyPage.cuentasHastaQueLasBorresPuedes" parts={[<strong />]} /></li>
				<li><RichText text="legal:privacyPage.invitadosSeAnonimizanDeForma" parts={[<strong />]} /></li>
				<li><RichText text="legal:privacyPage.alBorrarLaCuentaSeEliminan" parts={[<strong />]} /></li>
				<li><RichText text="legal:privacyPage.denunciasMientrasHaganFaltaPara" parts={[<strong />]} /></li>
				<li><RichText text="legal:privacyPage.registrosDeErroresDeLaAplicacion" parts={[<strong />]} /></li>
				<li><RichText text="legal:privacyPage.copiasDeSeguridad14DiasLo" parts={[<strong />]} /></li>
			</ul>

			<h2>{t("legal:privacyPage.quienMasInterviene")}</h2>
			<ul>
				<li><RichText text="legal:privacyPage.googleYDiscordSoloSiEliges" parts={[<strong />]} /></li>
				<li>
					<strong>{t("legal:privacyPage.alojamiento")}</strong>{" "}
					{HOSTING ??
						t("legal:privacyPage.laWebTodaviaNoTieneUn")}
				</li>
			</ul>

			<h2>{t("legal:privacyPage.cookiesYAlmacenamiento")}</h2>
			<p>{t("legal:privacyPage.soloSeUsanCookiesYAlmacenamiento")}</p>
			<ul>
				<li><RichText text="legal:privacyPage.cookiesLaDeSesionYLa" parts={[<strong />]} /></li>
				<li><RichText text="legal:privacyPage.almacenamientoDelNavegadorLos" parts={[<strong />]} /></li>
			</ul>
			<p>{t("legal:privacyPage.puedesBorrarlosDesdeTuNavegador")}</p>

			<h2>{t("legal:privacyPage.tusDerechos")}</h2>
			<p><RichText text="legal:privacyPage.puedesAccederATusDatos" parts={[<ContactLink />]} /></p>
			<p><RichText text="legal:privacyPage.siCreesQueNoSeHan" parts={[<TextLink href="https://www.aepd.es" target="_blank" rel="noopener noreferrer" />]} /></p>

			<h2>{t("legal:privacyPage.edad")}</h2>
			<p><RichText text="legal:privacyPage.hayQueTenerAlMenosAnos" values={{ MIN_AGE }} parts={[<Link to="/rules" />]} /></p>
		</LegalLayout>
	);
}
