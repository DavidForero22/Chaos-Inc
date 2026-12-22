// src/pages/HowToPlayPage.tsx

import BoardLayout from "../../components/how-to-play/BoardGuide";
import CoreMechanics from "../../components/how-to-play/CoreMechanics";
import GameTheme from "../../components/how-to-play/GameTheme";
import RolesAndObjectives from "../../components/how-to-play/RolesAndObjectives";
import TurnFlow from "../../components/how-to-play/TurnFlow";
import PageTitle from "../../components/ui/PageTitle";
import styles from "./HowToPlayPage.module.css";

// Índice del manual: pestañas adhesivas que llevan a cada capítulo
const CHAPTERS = [
	{ id: "theme-title", label: "Descripción", color: "#c9d6dc" },
	{ id: "roles-title", label: "Roles", color: "#fff35c" },
	{ id: "mechanics-title", label: "Mecánicas", color: "#f3b7a6" },
	{ id: "flow-title", label: "Turnos", color: "#bfe0c0" },
	{ id: "board-title", label: "El tablero", color: "#d6c8e6" },
];

export default function HowToPlayPage() {
	return (
		<main className={styles.manual}>
			<PageTitle
				title="Cómo jugar"
				kicker="Manual del empleado · Prohibido leerlo en horario laboral"
			/>

			<nav className={styles.flags} aria-label="Capítulos del manual">
				<ul>
					{CHAPTERS.map((chapter) => (
						<li key={chapter.id}>
							<a
								href={`#${chapter.id}`}
								style={{ backgroundColor: chapter.color }}
							>
								{chapter.label}
							</a>
						</li>
					))}
				</ul>
			</nav>

			<div className={styles.body}>
				<GameTheme />
				<hr />
				<RolesAndObjectives />
				<hr />
				<CoreMechanics />
				<hr />
				<TurnFlow />
				<hr />
				<BoardLayout />
			</div>
		</main>
	);
}
