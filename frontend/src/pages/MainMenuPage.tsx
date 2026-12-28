// src/pages/MainMenuPage.tsx
// Accesibilidad comprobada: SI

import type { CSSProperties } from "react";
import { NavLink } from "react-router-dom";
import styles from "./MainMenuPage.module.css";
import { RichText } from "../i18n/RichText.tsx";
import { t } from "../i18n";

type Person = {
	name: string;
	desk: string;
	icon: string;
	role: string;
	ink: string;
	tilt: string;
};

const STAFF: Person[] = [
	{
		get name() { return t("common:mainMenuPage.1_name"); },
		get desk() { return t("common:mainMenuPage.1_desk"); },
		icon: "/roles/boss_icon.webp",
		get role() { return t("common:mainMenuPage.1_role"); },
		ink: "var(--ar-jefe)",
		tilt: "-1.5deg",
	},
	{
		get name() { return t("common:mainMenuPage.2_name"); },
		get desk() { return t("common:mainMenuPage.2_desk"); },
		icon: "/roles/secretary_icon.webp",
		get role() { return t("common:mainMenuPage.2_role"); },
		ink: "var(--ar-secre)",
		tilt: "1deg",
	},
	{
		get name() { return t("common:mainMenuPage.3_name"); },
		get desk() { return t("common:mainMenuPage.3_desk"); },
		icon: "/roles/union_icon.webp",
		get role() { return t("common:mainMenuPage.3_role"); },
		ink: "var(--ar-sind)",
		tilt: "-0.8deg",
	},
	{
		get name() { return t("common:mainMenuPage.4_name"); },
		get desk() { return t("common:mainMenuPage.4_desk"); },
		icon: "/roles/intern_icon.webp",
		get role() { return t("common:mainMenuPage.4_role"); },
		ink: "var(--ar-beca)",
		tilt: "1.6deg",
	},
];

export default function MainMenuPage() {
	return (
		<div className={styles.page}>
			<p className={styles.intro}>{t("common:mainMenuPage.deLosCreadoresDeUhmmLa")}</p>

			<h1 className={styles.title}><RichText text="common:mainMenuPage.sobreviveALaReestructuracion" parts={[<em />]} /></h1>

			<div className={styles.cover}>
				<div>
					<p className={styles.lead}><RichText text="common:mainMenuPage.unJuegoDeRolesOcultosDe" parts={[<b className="ar-marca" />]} /></p>

					<div className={styles.actions}>
						<NavLink to="/rooms" className="ar-btn"><RichText text="common:mainMenuPage.verSalas" parts={[<span className="ar-flecha" aria-hidden="true" />]} /></NavLink>
						<NavLink to="/rooms?bots" className="ar-btn ar-btn--sec">{t("common:mainMenuPage.jugarContraBots")}</NavLink>
						<NavLink to="/how-to-play" className="ar-enlace">{t("common:mainMenuPage.leerElManual")}</NavLink>
					</div>

					<p className={styles.terms}>{t("common:mainMenuPage.juegoDeCartasOnlinePara3")}</p>
				</div>

				<figure className={styles.photo}>
					<span className={`ar-cinta ${styles.tape1}`} aria-hidden="true" />
					<span className={`ar-cinta ${styles.tape2}`} aria-hidden="true" />
					<div className={styles.print}>
						<img
							src="/home/oswaldo.webp"
							srcSet="/home/oswaldo-480.webp 480w, /home/oswaldo-800.webp 800w, /home/oswaldo.webp 1134w"
							sizes="(max-width: 1050px) 92vw, 620px"
							fetchPriority="high"
							width={1134}
							height={850}
							alt={t("common:mainMenuPage.oswaldoCalzasElJefeConUn")}
						/>
						<img src="/home/beso.svg" alt="" className={styles.kiss} />
					</div>
					<figcaption className={styles.caption}>
						<span className={styles.signature}>{t("common:mainMenuPage.oswaldoCalzas")}<svg viewBox="0 0 300 30" aria-hidden="true">
								<path d="M292 4C214 9 96 10 22 20c-20 3-19 9 3 7 62-6 128-13 196-11" />
							</svg>
						</span>
					</figcaption>
				</figure>
			</div>

			{/* Personajes, cada uno con su rol */}
			<section className={styles.staff} aria-label={t("common:mainMenuPage.personajes")}>
				<p className={`ar-boli ${styles.note}`}>{t("common:mainMenuPage.unoDeEstosMiente")}</p>
				<ul className={styles.badges}>
					{STAFF.map((person) => (
						<li
							key={person.role}
							className={styles.badge}
							style={
								{ "--tilt": person.tilt, "--ink": person.ink } as CSSProperties
							}
						>
							<img src={person.icon} alt="" width={72} height={76} className={styles.badgeImg} />
							<div>
								<p className={styles.badgeName}>{person.name}</p>
								<p className={styles.badgeDesk}>{person.desk}</p>
								<span className={styles.role}>{person.role}</span>
							</div>
						</li>
					))}
				</ul>
			</section>

			<p className={styles.devNote}>{t("common:mainMenuPage.esteJuegoHaSidoCreadoPor")}</p>
		</div>
	);
}
