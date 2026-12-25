// src/components/how-to-play/CoreMechanics.tsx

import { RichText } from "../../i18n/RichText.tsx";
import { t } from "../../i18n";

export default function CoreMechanics() {
	return (
		<section aria-labelledby="mechanics-title">
			<h2
				id="mechanics-title"
				className="text-2xl font-bold mb-4 text-tinta"
			>{t("guide:coreMechanics.n3MecanicasPrincipales")}</h2>

			<div className="space-y-6 text-tinta">
				<div>
					<h3 className="font-bold text-lg text-tinta mb-2">{t("guide:coreMechanics.aEstres")}</h3>
					<p><RichText text="guide:coreMechanics.enLugarDePuntosDeVida" parts={[<strong />, <em />]} /></p>
					<p><RichText text="guide:coreMechanics.todosLosJugadoresTienenUnMaximo" parts={[<strong />, <strong />]} /></p>
					<div className="flex justify-center flex-col text-center my-10">
						<div className="flex justify-center">
							<img
								src="/guide/energy.webp"
								width={384}
								height={396}
								className="w-60 h-auto"
								alt={t("guide:coreMechanics.ejemploDeIndicadorDeEstresEn")}
								loading="lazy"
							/>
						</div>
						<p className="text-sm mt-4 italic">{t("guide:coreMechanics.indicadorDeEstresEnLaInterfaz")}</p>
					</div>
					<p className="mb-4"><RichText text="guide:coreMechanics.aMasEstresMenosCartasPodras" parts={[<strong />]} /></p>{" "}
					<div className="flex justify-center flex-col text-center my-10">
						<div className="flex justify-center">
							<img
								src="/guide/energy-high.webp"
								width={1400}
								height={339}
								className="w-full max-w-160 h-auto"
								alt={t("guide:coreMechanics.ejemploDeLimiteDeCartasCon")}
								loading="lazy"
							/>
						</div>
						<p className="text-sm mt-4 italic">{t("guide:coreMechanics.limiteDeCartasTeniendoUnEstres")}</p>

						<div className="flex justify-center">
							<img
								src="/guide/energy-low.webp"
								width={1400}
								height={339}
								className="w-full max-w-160 mt-8 h-auto"
								alt={t("guide:coreMechanics.ejemploDeLimiteDeCartasCon2")}
								loading="lazy"
							/>
						</div>
						<p className="text-sm mt-4 italic">{t("guide:coreMechanics.limiteDeCartasTeniendoUnEstres2")}</p>
					</div>
				</div>
				<div>
					<h3 className="font-bold text-lg text-tinta mb-2">{t("guide:coreMechanics.bAlcance")}</h3>
					<p><RichText text="guide:coreMechanics.noTodosLosEmpleadosPueden" parts={[<strong />]} /></p>
					<ul className="list-disc pl-6 mt-2 space-y-1">
						<li><RichText text="guide:coreMechanics.losJugadoresSentadosATuLado" parts={[<strong />]} /></li>
						<li>{t("guide:coreMechanics.existenCartasPasivasQuePueden")}</li>
						<li>{t("guide:coreMechanics.alEliminarAUnJugadorNo")}</li>
					</ul>

					<div className="flex justify-center flex-col text-center my-10">
						<img
							src="/guide/distance-guide.webp"
							className="w-full h-auto bg-lamina shadow-[0_0_0_10px_var(--ar-lamina)]"
							width={737}
							height={419}
							alt={t("guide:coreMechanics.dibujoConceptualDeLaDistancia")}
							loading="lazy"
						/>
						<p className="text-sm mt-4 italic">{t("guide:coreMechanics.dibujoConceptualDeDistanciaDe")}</p>
						<div className="flex justify-center mt-8">
							<img
								src="/guide/distance.webp"
								width={852}
								height={488}
								className="w-full max-w-100 h-auto"
								alt={t("guide:coreMechanics.interfazMostrandoLaDistanciaAUn")}
								loading="lazy"
							/>
						</div>
						<p className="text-sm mt-4 italic">{t("guide:coreMechanics.enLaInterfazDelJuegoLa")}</p>
						<div className="flex justify-center mt-8">
							<img
								src="/guide/distance-out-of-range.webp"
								width={1400}
								height={426}
								className="w-full max-w-180 h-auto"
								alt={t("guide:coreMechanics.jugadoresFueraDeAlcance")}
								loading="lazy"
							/>
						</div>
						<p className="text-sm mt-4 italic">{t("guide:coreMechanics.alElegirUnaCartaDeAtaque")}</p>
					</div>
				</div>
				<div>
					<h3 className="font-bold text-lg text-tinta mb-4">{t("guide:coreMechanics.cCartas")}</h3>
					<p>{t("guide:coreMechanics.losJugadoresContaranCon")}</p>
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
						{[
							{
								type: t("guide:coreMechanics.ataques"),
								color: "bg-sind-fondo",
								border: "border-sind",
								text: t("guide:coreMechanics.aumentanElEstresALosOponentes"),
							},
							{
								type: t("guide:coreMechanics.salud"),
								color: "bg-beca-fondo",
								border: "border-beca",
								text: t("guide:coreMechanics.reducenTuCantidadDeEstres"),
							},
							{
								type: t("guide:coreMechanics.pasivas"),
								color: "bg-jefe-fondo",
								border: "border-jefe",
								text: t("guide:coreMechanics.efectosConstantesMaximo3"),
							},
							{
								type: t("guide:coreMechanics.utilidad"),
								color: "bg-gris-fondo",
								border: "border-tinta-2",
								text: t("guide:coreMechanics.robarCartasEsquivarAtaques"),
							},
						].map((card) => (
							<div
								key={card.type}
								className={`p-4 rounded-lg border-l-4 ${card.color} ${card.border}`}
							>
								<strong className="block text-tinta">{card.type}</strong>
								<p className="text-sm text-tinta">{card.text}</p>
							</div>
						))}
					</div>
				</div>
				{/* Cartas Caóticas */}
				<div className="bg-caos-fondo p-6 rounded-xl border border-caos/30">
					<h3 className="font-bold text-lg text-caos mb-2">{t("guide:coreMechanics.cartasCaoticas")}</h3>
					<p className="text-caos"><RichText text="guide:coreMechanics.sonCartasExtremadamentePoderosas" parts={[<strong />]} /></p>
				</div>{" "}
				<p>{t("guide:coreMechanics.elBordeDeLasCartasRepresenta")}</p>
				<div className="flex justify-center my-10">
					<img
						src="/guide/card-types.webp"
						width={1210}
						height={388}
						alt={t("guide:coreMechanics.ejemplosDeCartasConDiferentes")}
						loading="lazy"
					/>
				</div>
			</div>
		</section>
	);
}
