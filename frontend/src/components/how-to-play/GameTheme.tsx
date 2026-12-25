// src/components/how-to-play/GameTheme.tsx

import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";

export default function GameTheme() {
	return (
		<section aria-labelledby="theme-title">
			<h2 id="theme-title" className="text-2xl font-bold mb-4 text-gray-800">{t("guide:gameTheme.n1Descripcion")}</h2>
			<div className="space-y-3 text-gray-700 leading-relaxed">
				<p><RichText text="guide:gameTheme.chaosResourcesEsUnJuegoDe" parts={[<strong />]} /></p>
				<p><RichText text="guide:gameTheme.aExcepcionDelJefeCuyoRol" parts={[<strong />]} /></p>
			</div>
		</section>
	);
}
