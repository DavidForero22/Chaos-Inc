import { Link } from "react-router-dom";
import { OWNER } from "../../data/app/legal";
import LegalLayout, { ContactLink } from "./LegalLayout";
import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";

export default function LegalNoticePage() {
	return (
		<LegalLayout title={t("legal:legalNoticePage.avisoLegal")}>
			<h2>{t("legal:legalNoticePage.quienEstaDetras")}</h2>
			<p><RichText text="legal:legalNoticePage.elTitularDeChaosResourcesEs" values={{ OWNER }} parts={[<strong />, <ContactLink />]} /></p>
			<p>{t("legal:legalNoticePage.esUnProyectoDeFinDe")}</p>

			<h2>{t("legal:legalNoticePage.autoria")}</h2>
			<ul>
				<li>{t("legal:legalNoticePage.ilustracionesDeLosRolesDanitron")}</li>
				<li>{t("legal:legalNoticePage.logrosEnEstiloPixeladoPayasy")}</li>
				<li>{t("legal:legalNoticePage.elRestoDeIlustracionesDibujadasA", { OWNER })}</li>
				<li>{t("legal:legalNoticePage.fuentesKalamLondrinaSolidYMrs")}</li>
			</ul>
			<p><RichText text="legal:legalNoticePage.cadaDibujoPerteneceASuAutor" parts={[<Link to="/know-more" />]} /></p>
			<p>{t("legal:legalNoticePage.lasMecanicasSeInspiranEnEl")}</p>

			<h2>{t("legal:legalNoticePage.siAlgoVulneraTusDerechos")}</h2>
			<p><RichText text="legal:legalNoticePage.escribePor" parts={[<ContactLink />]} /></p>

			<h2>{t("legal:legalNoticePage.disponibilidad")}</h2>
			<p>{t("legal:legalNoticePage.elJuegoSeOfreceTalComo")}</p>
		</LegalLayout>
	);
}
