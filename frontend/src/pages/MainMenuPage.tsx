// src/pages/MainMenuPage.tsx
// Accesibilidad comprobada: SI

import type { CSSProperties } from "react";
import { NavLink } from "react-router-dom";
import styles from "./MainMenuPage.module.css";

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
		name: "Oswaldo Calzas",
		desk: "Despacho principal",
		icon: "/roles/boss_icon.webp",
		role: "Jefe",
		ink: "var(--ar-jefe)",
		tilt: "-1.5deg",
	},
	{
		name: "Gusi Baboncia",
		desk: "Mesa junto al fax",
		icon: "/roles/secretary_icon.webp",
		role: "Secretario",
		ink: "var(--ar-secre)",
		tilt: "1deg",
	},
	{
		name: "Torete y Samuel",
		desk: "Sala de descanso",
		icon: "/roles/union_icon.webp",
		role: "Sindicato",
		ink: "var(--ar-sind)",
		tilt: "-0.8deg",
	},
	{
		name: "Petrana",
		desk: "Junto a la fotocopiadora",
		icon: "/roles/intern_icon.webp",
		role: "Becaria",
		ink: "var(--ar-beca)",
		tilt: "1.6deg",
	},
];

export default function MainMenuPage() {
	return (
		<div className={styles.page}>
			<p className={styles.intro}>
				De los creadores de... Uhmm... La verdad es que soy programador
				backend, no game designer (?)
			</p>

			<h1 className={styles.title}>
				Sobrevive a la <em>reestructuración</em>
			</h1>

			<div className={styles.cover}>
				<div>
					<p className={styles.lead}>
						Un juego de roles ocultos de 15 a 30 minutos.{" "}
						<b className="ar-marca">El Jefe es el único que enseña su rol.</b>{" "}
						El resto miente: quien se presenta como Secretario puede ser la
						Becaria que quiere su despacho.
					</p>

					<div className={styles.actions}>
						<NavLink to="/rooms" className="ar-btn">
							Ver salas{" "}
							<span className="ar-flecha" aria-hidden="true">
								→
							</span>
						</NavLink>
						<NavLink to="/how-to-play" className="ar-enlace">
							Leer el manual
						</NavLink>
					</div>

					<p className={styles.terms}>
						Juego de cartas online para 3 a 6 personas. Gratis, sin instalar nada y sin
						cuenta: puedes entrar como invitado.
					</p>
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
							alt="Oswaldo Calzas, el Jefe, con un puro y un fajo de billetes"
						/>
						<img src="/home/beso.svg" alt="" className={styles.kiss} />
					</div>
					<figcaption className={styles.caption}>
						<span className={styles.signature}>
							Oswaldo Calzas
							<svg viewBox="0 0 300 30" aria-hidden="true">
								<path d="M292 4C214 9 96 10 22 20c-20 3-19 9 3 7 62-6 128-13 196-11" />
							</svg>
						</span>
					</figcaption>
				</figure>
			</div>

			{/* Personajes, cada uno con su rol */}
			<section className={styles.staff} aria-label="Personajes">
				<p className={`ar-boli ${styles.note}`}>
					Uno de estos miente...
				</p>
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

			<p className={styles.devNote}>
				Este juego ha sido creado por una única persona y se encuentra en
				desarrollo, por lo que podrían presentarse errores imprevistos.
				Agradecería que se me comunicasen estos fallos o cualquier sugerencia
				en lugar de maldecir a mis ancestros :).
			</p>
		</div>
	);
}
