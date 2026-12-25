// src/components/how-to-play/BoardGuide.tsx

import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";

export default function BoardLayout() {
	return (
		<section aria-labelledby="board-title">
			<h2 id="board-title" className="text-2xl font-bold mb-4 text-tinta">{t("guide:boardGuide.n5ElTableroDeJuego")}</h2>
			<p className="mb-6 text-tinta">{t("guide:boardGuide.todoBuenEmpleadoDebeConocerSu")}</p>

			<h3 className="font-bold mt-7 mb-3">{" "}{t("guide:boardGuide.aJugadores")}</h3>
			<div className="mb-8 flex justify-center">
				<img
					src="/guide/board-rivals.webp"
					width={1400}
					height={426}
					alt={t("guide:boardGuide.jugadoresEnElTableroMostrando")}
					className="w-full max-w-180 h-auto"
					loading="lazy"
				/>
			</div>

			<p className="text-tinta pt-1">{t("guide:boardGuide.elRestoDeJugadoresDeLa")}</p>

			<h3 className="font-bold mt-7 mb-3">{" "}{t("guide:boardGuide.bInformacionPersonal")}</h3>
			<div className="mb-8 flex justify-center">
				<img
					src="/guide/board-sheet.webp"
					width={384}
					height={426}
					alt={t("guide:boardGuide.informacionPersonalDelJugadorRol")}
					className="w-60 h-auto"
					loading="lazy"
				/>
			</div>

			<p className="text-tinta pt-1">{t("guide:boardGuide.seMuestraTuInformacionCualEs")}</p>

			<h3 className="font-bold mt-7 mb-3">{" "}{t("guide:boardGuide.cTuMano")}</h3>
			<div className="mb-8 flex justify-center">
				<img
					src="/guide/board-hand.webp"
					width={1400}
					height={320}
					alt={t("guide:boardGuide.manoDelJugadorConCartasY")}
					className="w-full max-w-180 h-auto"
					loading="lazy"
				/>
			</div>

			<p className="text-tinta pt-1"><RichText text="guide:boardGuide.tusCartasDisponiblesEncimaTienes" parts={[<strong />, <strong />, <strong />]} /></p>

			<h3 className="font-bold mt-7 mb-3">{" "}{t("guide:boardGuide.dMenu")}</h3>
			<div className="mb-8 flex justify-center">
				<img
					src="/guide/board-menu.webp"
					width={428}
					height={126}
					alt={t("guide:boardGuide.botonesDeMenuSalirChatHistorial")}
					className="w-60 h-auto"
					loading="lazy"
				/>
			</div>

			<p className="text-tinta pt-1">{t("guide:boardGuide.botonesParaSalirDeLaPartida")}</p>

			<h3 className="font-bold mt-7 mb-3">{" "}{t("guide:boardGuide.eEstadoDeLaSala")}</h3>
			<div className="mb-8 flex justify-center">
				<img
					src="/guide/board-room.webp"
					width={464}
					height={88}
					alt={t("guide:boardGuide.estadoDeLaSalaCartasRestantes")}
					className="w-60 h-auto"
					loading="lazy"
				/>
			</div>

			<p className="text-tinta pt-1">{t("guide:boardGuide.informacionGeneralDeLaPartida")}</p>
		</section>
	);
}
