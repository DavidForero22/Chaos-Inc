// src/components/how-to-play/BoardGuide.tsx

import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";

export default function BoardLayout() {
	return (
		<section aria-labelledby="board-title">
			<h2 id="board-title" className="text-2xl font-bold mb-4 text-gray-800">{t("guide:boardGuide.n5ElTableroDeJuego")}</h2>
			<p className="mb-6 text-gray-700">{t("guide:boardGuide.todoBuenEmpleadoDebeConocerSu")}</p>

			<h3 className="font-bold mt-7 mb-3">{" "}{t("guide:boardGuide.aJugadores")}</h3>
			<div className="mb-8 flex justify-center">
				<img
					src="/guide/ui-players.webp"
					width={455}
					height={368}
					alt={t("guide:boardGuide.jugadoresEnElTableroMostrando")}
					className="w-100 h-auto object-cover"
					loading="lazy"
				/>
			</div>

			<p className="text-gray-700 pt-1">{t("guide:boardGuide.elRestoDeJugadoresDeLa")}</p>

			<h3 className="font-bold mt-7 mb-3">{" "}{t("guide:boardGuide.bInformacionPersonal")}</h3>
			<div className="mb-8 flex justify-center">
				<img
					src="/guide/ui-stats.webp"
					width={301}
					height={315}
					alt={t("guide:boardGuide.informacionPersonalDelJugadorRol")}
					className="w-70 h-auto object-cover"
					loading="lazy"
				/>
			</div>

			<p className="text-gray-700 pt-1">{t("guide:boardGuide.seMuestraTuInformacionCualEs")}</p>

			<h3 className="font-bold mt-7 mb-3">{" "}{t("guide:boardGuide.cTuMano")}</h3>
			<div className="mb-8 flex justify-center">
				<img
					src="/guide/ui-player-hand.webp"
					width={705}
					height={277}
					alt={t("guide:boardGuide.manoDelJugadorConCartasY")}
					className="w-160 h-auto object-cover"
					loading="lazy"
				/>
			</div>

			<p className="text-gray-700 pt-1"><RichText text="guide:boardGuide.tusCartasDisponiblesEncimaTienes" parts={[<strong />, <strong />, <strong />]} /></p>

			<h3 className="font-bold mt-7 mb-3">{" "}{t("guide:boardGuide.dMenu")}</h3>
			<div className="mb-8 flex justify-center">
				<img
					src="/guide/ui-buttons.webp"
					width={188}
					height={53}
					alt={t("guide:boardGuide.botonesDeMenuSalirChatHistorial")}
					className="w-60 h-auto object-cover"
					loading="lazy"
				/>
			</div>

			<p className="text-gray-700 pt-1">{t("guide:boardGuide.botonesParaSalirDeLaPartida")}</p>

			<h3 className="font-bold mt-7 mb-3">{" "}{t("guide:boardGuide.eEstadoDeLaSala")}</h3>
			<div className="mb-8 flex justify-center">
				<img
					src="/guide/ui-room-status.webp"
					width={158}
					height={54}
					alt={t("guide:boardGuide.estadoDeLaSalaCartasRestantes")}
					className="w-50 h-auto object-cover"
					loading="lazy"
				/>
			</div>

			<p className="text-gray-700 pt-1">{t("guide:boardGuide.informacionGeneralDeLaPartida")}</p>
		</section>
	);
}
