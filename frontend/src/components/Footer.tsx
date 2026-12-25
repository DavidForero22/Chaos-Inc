// src/components/Footer.tsx
// Pie de página: ficha de tarjetero con la marca, las secciones y el contacto.

import { Link } from "react-router-dom";
import { FaLinkedin, FaGithub } from "react-icons/fa";
import { LEGAL_LINKS } from "../data/app/legal";
import styles from "./Footer.module.css";
import { t } from "../i18n";

const SECTIONS = [
	{ to: "/", get label() { return t("common:footer.1_label"); } },
	{ to: "/rooms", get label() { return t("common:footer.2_label"); } },
	{ to: "/leaderboard", get label() { return t("common:footer.3_label"); } },
	{ to: "/how-to-play", get label() { return t("common:footer.4_label"); } },
	{ to: "/know-more", get label() { return t("common:footer.5_label"); } },
];

export default function Footer() {
	return (
		<footer className={styles.wrap}>
			<div className={styles.card}>
				<div className={`${styles.col} ${styles.brand}`}>
					<div className={styles.logo}>
						<img src="/favicon.svg" alt="" width={58} height={58} />
						<p className={styles.name}>{t("common:footer.chaosResources")}</p>
					</div>
					<p className={styles.tagline}>{t("common:footer.unJuegoDeRolesOcultosDe")}</p>
				</div>

				<nav className={styles.col} aria-label={t("common:footer.seccionesDelPieDePagina")}>
					<p className={styles.heading}>{t("common:footer.secciones")}</p>
					<ul className={styles.list}>
						{SECTIONS.map((s) => (
							<li key={s.to}>
								<Link to={s.to} className={styles.link}>
									{s.label}
								</Link>
							</li>
						))}
					</ul>
				</nav>

				<div className={styles.col}>
					<p className={styles.heading}>{t("common:footer.contacto")}</p>
					<ul className={styles.list}>
						<li>
							<a href="https://www.linkedin.com/in/david-fs/" target="_blank" rel="noopener noreferrer" className={`${styles.link} ${styles.contact}`}>
								<FaLinkedin aria-hidden="true" />{" "}{t("common:footer.linkedin")}</a>
						</li>
						<li>
							<a href="https://github.com/DavidForero22" target="_blank" rel="noopener noreferrer" className={`${styles.link} ${styles.contact}`}>
								<FaGithub aria-hidden="true" />{" "}{t("common:footer.github")}</a>
						</li>
					</ul>
				</div>

				<div className={styles.bar}>
					<p>{t("common:footer.chaosResources2", { getFullYear: new Date().getFullYear() })}</p>
					<nav aria-label={t("common:footer.informacionLegal")}>
						{LEGAL_LINKS.map((l) => (
							<Link key={l.to} to={l.to} className={styles.link}>
								{l.label}
							</Link>
						))}
					</nav>
				</div>
			</div>
		</footer>
	);
}
