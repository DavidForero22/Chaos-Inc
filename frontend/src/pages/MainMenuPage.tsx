// src/pages/MainMenuPage.tsx
// Accesibilidad comprobada: SI

import { useState, type CSSProperties } from "react";
import { NavLink } from "react-router-dom";
import styles from "./MainMenuPage.module.css";

type HiddenRole = {
	name: string;
	desk: string;
	icon: string;
	role: string;
	ink: string;
	tilt: string;
};

const HIDDEN_ROLES: HiddenRole[] = [
	{
		name: "Gusi Baboncia",
		desk: "Mesa junto al fax",
		icon: "/roles/secretary_icon.png",
		role: "Secretario",
		ink: "var(--ar-secre)",
		tilt: "1deg",
	},
	{
		name: "Torete y Samuel",
		desk: "Sala de descanso",
		icon: "/roles/union_icon.png",
		role: "Sindicato",
		ink: "var(--ar-sind)",
		tilt: "-0.8deg",
	},
	{
		name: "Petrana",
		desk: "Junto a la fotocopiadora",
		icon: "/roles/intern_icon.png",
		role: "Becaria",
		ink: "var(--ar-beca)",
		tilt: "1.6deg",
	},
];

function RoleBadge({ person }: { person: HiddenRole }) {
	const [open, setOpen] = useState(false);

	return (
		<li className={styles.badge} style={{ "--tilt": person.tilt } as CSSProperties}>
			<img src={person.icon} alt="" className={styles.badgeImg} />
			<div>
				<p className={styles.badgeName}>{person.name}</p>
				<p className={styles.badgeDesk}>{person.desk}</p>
				<button
					type="button"
					className={`${styles.role} ${open ? styles.roleOpen : styles.roleHidden}`}
					style={{ "--ink": person.ink } as CSSProperties}
					aria-expanded={open}
					aria-label={
						open
							? `${person.name}: ${person.role}`
							: `Destapar el rol de ${person.name}`
					}
					onClick={() => setOpen(!open)}
				>
					{open ? person.role : "Destapar"}
				</button>
			</div>
		</li>
	);
}

export default function MainMenuPage() {
	return (
		<main className={styles.page}>
			{/* Cabecera de circular interna */}
			<dl className={styles.memo}>
				<dt>De:</dt>
				<dd>Dirección general</dd>
				<dt>Para:</dt>
				<dd>Toda la plantilla (de 3 a 6 personas)</dd>
				<dt>Asunto:</dt>
				<dd>Su continuidad en la empresa</dd>
			</dl>

			<div className={styles.headline}>
				<h1 className={styles.title}>
					Sobrevive a la <em>reestructuración</em>
				</h1>
				<span className={`ar-sello ${styles.stamp}`} aria-hidden="true">
					Urgente
				</span>
			</div>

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
							Ver salas abiertas{" "}
							<span className="ar-flecha" aria-hidden="true">
								→
							</span>
						</NavLink>
						<NavLink to="/how-to-play" className="ar-enlace">
							Leer el manual
						</NavLink>
					</div>
				</div>

				<figure className={styles.photo}>
					<span className={`ar-cinta ${styles.tape1}`} aria-hidden="true" />
					<span className={`ar-cinta ${styles.tape2}`} aria-hidden="true" />
					<img
						src="/roles/role_reveal_boss.jpeg"
						alt="Oswaldo Calzas, el Jefe, con un puro y un fajo de billetes"
					/>
					<figcaption className={styles.caption}>
						Oswaldo, el día que bajó los sueldos
					</figcaption>
				</figure>
			</div>

			{/* Organigrama: el Jefe es público, el resto se destapa */}
			<section className={styles.staff} aria-labelledby="organigrama">
				<p className={`ar-boli ${styles.note}`} aria-hidden="true">
					Uno de estos miente. O tres.
				</p>
				<h2 id="organigrama" className={styles.staffTitle}>
					<span>Organigrama vigente</span>
					<span aria-hidden="true">Actualizado: nunca</span>
				</h2>
				<ul className={styles.badges}>
					<li className={styles.badge} style={{ "--tilt": "-1.5deg" } as CSSProperties}>
						<img src="/roles/boss_icon.png" alt="" className={styles.badgeImg} />
						<div>
							<p className={styles.badgeName}>Oswaldo Calzas</p>
							<p className={styles.badgeDesk}>Despacho principal</p>
							<span className={`${styles.role} ${styles.rolePublic}`}>Jefe</span>
						</div>
					</li>
					{HIDDEN_ROLES.map((person) => (
						<RoleBadge key={person.role} person={person} />
					))}
				</ul>
			</section>

			<p className={styles.devNote}>
				Este juego ha sido creado por una única persona y se encuentra en
				desarrollo, por lo que podrían presentarse errores imprevistos.
				Agradecería que se me comunicasen estos fallos o cualquier sugerencia
				en lugar de maldecir a mis ancestros :).
			</p>
		</main>
	);
}
