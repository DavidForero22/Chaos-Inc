// src/components/Footer.tsx
// Pie de página: ficha de tarjetero con la marca, las secciones y el contacto.

import { Link } from "react-router-dom";
import { FaLinkedin, FaGithub } from "react-icons/fa";
import { LEGAL_LINKS } from "../data/app/legal";
import styles from "./Footer.module.css";

const SECTIONS = [
	{ to: "/", label: "Inicio" },
	{ to: "/rooms", label: "Salas" },
	{ to: "/leaderboard", label: "Clasificación" },
	{ to: "/how-to-play", label: "Cómo jugar" },
	{ to: "/know-more", label: "Saber más" },
];

export default function Footer() {
	return (
		<footer className={styles.wrap}>
			<div className={styles.card}>
				<div className={`${styles.col} ${styles.brand}`}>
					<div className={styles.logo}>
						<img src="/favicon.svg" alt="" width={58} height={58} />
						<p className={styles.name}>Chaos Resources</p>
					</div>
					<p className={styles.tagline}>Un juego de roles ocultos de 15 a 30 minutos para 3 a 6 personas.</p>
				</div>

				<nav className={styles.col} aria-label="Secciones del pie de página">
					<p className={styles.heading}>Secciones</p>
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
					<p className={styles.heading}>Contacto</p>
					<ul className={styles.list}>
						<li>
							<a href="https://www.linkedin.com/in/david-fs/" target="_blank" rel="noopener noreferrer" className={`${styles.link} ${styles.contact}`}>
								<FaLinkedin aria-hidden="true" /> LinkedIn
							</a>
						</li>
						<li>
							<a href="https://github.com/DavidForero22" target="_blank" rel="noopener noreferrer" className={`${styles.link} ${styles.contact}`}>
								<FaGithub aria-hidden="true" /> GitHub
							</a>
						</li>
					</ul>
				</div>

				<div className={styles.bar}>
					<p>© {new Date().getFullYear()} Chaos Resources</p>
					<nav aria-label="Información legal">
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
