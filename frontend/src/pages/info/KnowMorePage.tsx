// src/pages/KnowMorePage.tsx

import { Link } from "react-router-dom";
import PageTitle from "../../components/ui/PageTitle";
import VersionTower from "../../components/know-more/VersionTower";
import styles from "./KnowMorePage.module.css";
import { t } from "../../i18n";

const ARTISTS = [
	{
		get name() { return t("about:knowMorePage.1_name"); },
		get role() { return t("about:knowMorePage.1_role"); },
		avatar: "/acknowledgments/dani.png",
		link: { href: "https://discord.dog/1025390449550164000", get label() { return t("about:knowMorePage.1_link_label"); } },
		works: [
			{ src: "/gallery/role_reveal_boss-400.webp", get alt() { return t("about:knowMorePage.1_works_1_alt"); } },
			{ src: "/gallery/role_reveal_secretary-400.webp", get alt() { return t("about:knowMorePage.1_works_2_alt"); } },
			{ src: "/gallery/role_reveal_intern-400.webp", get alt() { return t("about:knowMorePage.1_works_3_alt"); } },
			{ src: "/gallery/role_reveal_union-400.webp", get alt() { return t("about:knowMorePage.1_works_4_alt"); } },
		],
	},
	{
		get name() { return t("about:knowMorePage.2_name"); },
		get role() { return t("about:knowMorePage.2_role"); },
		avatar: "/acknowledgments/isa.png",
		link: { href: "https://vgen.co/unapayasy", get label() { return t("about:knowMorePage.2_link_label"); } },
		works: [
			{ src: "/achievements/ach_6_big.webp", get alt() { return t("about:knowMorePage.2_works_1_alt"); } },
			{ src: "/achievements/ach_4_big.webp", get alt() { return t("about:knowMorePage.2_works_2_alt"); } },
			{ src: "/achievements/ach_5_big.webp", get alt() { return t("about:knowMorePage.2_works_3_alt"); } },
			{ src: "/achievements/ach_7_big.webp", get alt() { return t("about:knowMorePage.2_works_4_alt"); } },
		],
	},
];

export default function KnowMorePage() {
	return (
		<div className={styles.page}>
			<PageTitle title={t("about:knowMorePage.saberMas")} kicker={t("about:knowMorePage.sobreChaosResources")} />

			<div className={styles.intro}>
				<p>{t("about:knowMorePage.chaosResourcesHaSidoDesarrollado")}</p>
				<p>{t("about:knowMorePage.estaBasadoEnElJuegoDe")}</p>
				<p>{t("about:knowMorePage.losRolesSonDeDanitronY")}</p>
			</div>

			<section className={styles.section}>
				<h2>{t("about:knowMorePage.historialDeVersiones")}</h2>
				<p>{t("about:knowMorePage.pulsaUnaVersionParaVerQue")}</p>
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
					<Link to="/archivo" className={styles.dot} aria-label={t("about:knowMorePage.unPuntoGris")} />
				</div>
			</section>

			<section className={styles.section}>
				<h2>{t("about:knowMorePage.agradecimientosEspeciales")}</h2>
				<p>{t("about:knowMorePage.agradezcoElEsfuerzoDeEstas")}</p>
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
