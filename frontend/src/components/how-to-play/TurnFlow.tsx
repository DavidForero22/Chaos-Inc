// src/components/how-to-play/TurnFlow.tsx

import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";

export default function TurnFlow() {
	return (
		<section aria-labelledby="flow-title">
			<h2 id="flow-title" className="text-2xl font-bold mb-4 text-gray-800">{t("guide:turnFlow.n4FlujoDeTurnos")}</h2>
			<p className="mb-4 text-gray-700">{t("guide:turnFlow.cadaTurnoSeDivideEnTres")}</p>

			<ol className="list-decimal pl-6 space-y-4 text-gray-700 marker:font-bold marker:text-gray-900">
				<li><RichText text="guide:turnFlow.repartoDeCartasElJugadorRoba" parts={[<strong />, <br />, <strong />]} /></li>
				<li><RichText text="guide:turnFlow.faseDeAccionElJugadorJuega" parts={[<strong />, <br />, <strong />]} /></li>
				<li><RichText text="guide:turnFlow.faseDeDescarteAlFinalizarSi" parts={[<strong />, <br />, <strong />]} /></li>
			</ol>
		</section>
	);
}
