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
						<img
							src="/guide/stress-guide.webp"
							className="w-full h-auto bg-lamina shadow-[0_0_0_10px_var(--ar-lamina)]"
							width={675}
							height={151}
							alt={t("guide:coreMechanics.dibujoConceptualDeLaBarraDe")}
							loading="lazy"
						/>
						<p className="text-sm mt-4 italic">{t("guide:coreMechanics.dibujoConceptualDelEstres")}</p>

						<div className="flex justify-center">
							<img
								src="/guide/stress-example.webp"
								width={374}
								height={166}
								className="w-90 mt-8"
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
								src="/guide/stress-low-example.webp"
								width={540}
								height={177}
								className="w-110"
								alt={t("guide:coreMechanics.ejemploDeLimiteDeCartasCon")}
								loading="lazy"
							/>
						</div>
						<p className="text-sm mt-4 italic">{t("guide:coreMechanics.limiteDeCartasTeniendoUnEstres")}</p>

						<div className="flex justify-center">
							<img
								src="/guide/stress-high-example.webp"
								width={524}
								height={181}
								className="w-110 mt-8"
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
								src="/guide/distance-example.webp"
								width={577}
								height={123}
								className="w-140"
								alt={t("guide:coreMechanics.interfazMostrandoLaDistanciaAUn")}
								loading="lazy"
							/>
						</div>
						<p className="text-sm mt-4 italic">{t("guide:coreMechanics.enLaInterfazDelJuegoLa")}</p>
						<div className="flex justify-center mt-8">
							<img
								src="/guide/distance-invalid-example.webp"
								width={504}
								height={390}
								className="w-100"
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
						src="/guide/cards_example.webp"
						width={787}
						height={215}
						alt={t("guide:coreMechanics.ejemplosDeCartasConDiferentes")}
						loading="lazy"
					/>
				</div>
			</div>
		</section>
	);
}
