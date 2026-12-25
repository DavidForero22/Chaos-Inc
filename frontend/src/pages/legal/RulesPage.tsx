import { Link } from "react-router-dom";
import { MIN_AGE, OWNER } from "../../data/app/legal";
import LegalLayout, { ContactLink } from "./LegalLayout";
import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";

export default function RulesPage() {
	return (
		<LegalLayout title={t("legal:rulesPage.normasDeUso")}>
			<h2>{t("legal:rulesPage.paraJugar")}</h2>
			<ul>
				<li>{t("legal:rulesPage.tienesQueTenerAlMenosAnos", { MIN_AGE })}</li>
				<li>{t("legal:rulesPage.puedesEntrarComoInvitadoOCrear")}</li>
				<li>{t("legal:rulesPage.cuidaTuContrasenaYNoCompartas")}</li>
			</ul>

			<h2>{t("legal:rulesPage.queNoEstaPermitido")}</h2>
			<ul>
				<li>{t("legal:rulesPage.insultarAcosarOAmenazarTambien")}</li>
				<li>{t("legal:rulesPage.nombresOfensivosQueSuplantenA")}</li>
				<li>{t("legal:rulesPage.hacerTrampasUsarProgramasQue")}</li>
				<li>{t("legal:rulesPage.abandonarPartidasAPropositoPara")}</li>
				<li>{t("legal:rulesPage.intentarEntrarEnCuentasAjenas")}</li>
				<li>{t("legal:rulesPage.enviarDenunciasFalsas")}</li>
			</ul>
			<p>{t("legal:rulesPage.mentirSobreTuRolDuranteLa")}</p>

			<h2>{t("legal:rulesPage.denunciasYSanciones")}</h2>
			<p>{t("legal:rulesPage.puedesDenunciarAOtroJugadorDesde")}</p>
			<p><RichText text="legal:rulesPage.siCreesQueEsUnError" parts={[<ContactLink />]} /></p>

			<h2>{t("legal:rulesPage.irteCuandoQuieras")}</h2>
			<p><RichText text="legal:rulesPage.puedesBorrarTuCuentaDesdeEl" parts={[<Link to="/privacy" />]} /></p>

			<h2>{t("legal:rulesPage.elServicio")}</h2>
			<p>{t("legal:rulesPage.mantieneElJuegoDeFormaGratuita", { OWNER })}</p>
		</LegalLayout>
	);
}
