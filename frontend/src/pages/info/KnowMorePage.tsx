// src/pages/KnowMorePage.tsx

import { Link } from "react-router-dom";
import PageTitle from "../../components/ui/PageTitle";
import VersionTower from "../../components/know-more/VersionTower";
import styles from "./KnowMorePage.module.css";

const ARTISTS = [
	{
		name: "Danitron",
		role: "Artista de los roles",
		avatar: "/acknowledgments/dani.png",
		link: { href: "https://discord.dog/1025390449550164000", label: "Discord de Danitron" },
		works: [
			{ src: "/gallery/role_reveal_boss-400.webp", alt: "El Jefe" },
			{ src: "/gallery/role_reveal_secretary-400.webp", alt: "El Secretario" },
			{ src: "/gallery/role_reveal_intern-400.webp", alt: "La Becaria" },
			{ src: "/gallery/role_reveal_union-400.webp", alt: "El Sindicato" },
		],
	},
	{
		name: "Payasy",
		role: "Artista de los logros pixelados",
		avatar: "/acknowledgments/isa.png",
		link: { href: "https://vgen.co/unapayasy", label: "Comisiones de Payasy" },
		works: [
			{ src: "/achievements/ach_6_big.webp", alt: "Logro «Heredero del Poder»" },
			{ src: "/achievements/ach_4_big.webp", alt: "Logro «Abajo con el Trabajo»" },
			{ src: "/achievements/ach_5_big.webp", alt: "Logro «Solo ante el Peligro»" },
			{ src: "/achievements/ach_7_big.webp", alt: "Logro «Sin Bolsillos»" },
		],
	},
];

export default function KnowMorePage() {
	return (
		<div className={styles.page}>
			<PageTitle title="Saber más" kicker="Sobre Chaos Resources" />

			<div className={styles.intro}>
				<p>
					Chaos Resources ha sido desarrollado por una única persona, naciendo como
					un proyecto de fin de curso para un grado de formación profesional
					superior en Desarrollo de Aplicaciones Web en el centro educativo
					U-Tad.
				</p>
				<p>
					Está basado en el juego de mesa BANG!, con diferencias en las
					mecánicas de juego y la temática. No se busca plagiar el juego
					original, sino presentar nuevas ideas y cambios en las bases del
					mismo.
				</p>
				<p>
					Los roles son de Danitron y los logros pixelados, de Payasy. El resto de
					ilustraciones las he dibujado a mano o generado con inteligencia artificial.
				</p>
			</div>

			<section className={styles.section}>
				<h2>Historial de versiones</h2>
				<p>Pulsa una versión para ver qué cambió.</p>
				<div className={styles.city}>
					<svg
						className={styles.skyline}
						viewBox="0 0 1120 420"
						preserveAspectRatio="xMidYMax slice"
						aria-hidden="true"
					>
						<path d="M0 420V190h70v-60h80v90h60V90h90v150h70v-90h110v120h80V120h90v110h70V60h100v170h80v-80h90v110h130v160z" />
						<path
							className={styles.lights}
							d="M95 160v90M240 120v130M400 190v80M640 160v90M790 100v130M960 190v70"
						/>
					</svg>

					<VersionTower />
					{/* Entrada a la habitación secreta (logro «Creado por…») */}
					<Link to="/archivo" className={styles.dot} aria-label="Un punto gris" />
				</div>
			</section>

			<section className={styles.section}>
				<h2>Agradecimientos especiales</h2>
				<p>
					Agradezco el esfuerzo de estas personas que contribuyeron en el desarrollo
					del proyecto:
				</p>
				<div className={styles.artists}>
					{ARTISTS.map((artist) => (
						<article key={artist.name}>
							<img className={styles.avatar} src={artist.avatar} alt="" loading="lazy" />
							<div>
								<h3>{artist.name}</h3>
								<p>{artist.role}</p>
								<div className={styles.works}>
									{artist.works.map((work) => (
										<img key={work.src} src={work.src} alt={work.alt} loading="lazy" />
									))}
								</div>
								<a
									className={`ar-btn ar-btn--sm ${styles.link}`}
									href={artist.link.href}
									target="_blank"
									rel="noopener noreferrer"
								>
									{artist.link.label}
								</a>
							</div>
						</article>
					))}
				</div>
			</section>
		</div>
	);
}
