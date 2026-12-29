// src/components/game/lab/StagePanel.tsx
// Las animaciones de la mesa, una a una: quién actúa, cámara lenta y repetir.
// Accesibilidad comprobada: SI

import { useState } from "react";
import { useStageStore } from "../../../store/game/useStageStore";
import { clearStage } from "../animations/director";
import { showDemo, type Demo, type DemoCast } from "./simulation";
import styles from "./GameLab.module.css";

const CASTS: [DemoCast, string][] = [
	["me", "Tú"],
	["against", "Contra ti"],
	["others", "Entre ellos"],
];

const GROUPS: { title: string; demos: [Demo, string][] }[] = [
	{ title: "Atacar y brazos", demos: [["attack", "Atacar"], ["toast", "Cañas"], ["potato", "Lanzapatatas"], ["inspection", "Inspección"]] },
	{ title: "En la mesa", demos: [["equip", "Equiparse"], ["tea", "Té"], ["quit", "Morir"], ["dodge", "Esquivar"], ["shield", "Escudo"], ["steal", "Robar"]] },
	{ title: "Golpe final", demos: [["blow-stapler", "Grapadora"], ["blow-potato", "Lanzapatatas"], ["blow-folder", "Inspección"]] },
];

const SLOW = 0.3;

export function StagePanel() {
	const [cast, setCast] = useState<DemoCast>("me");
	const [last, setLast] = useState<Demo>("attack");
	const isSlow = useStageStore((s) => s.speed !== 1);

	const show = (demo: Demo) => {
		setLast(demo);
		// Sin esperar a la que estuviera en marcha
		clearStage();
		showDemo(demo, cast);
	};

	return (
		<section className={styles.demos} aria-label="Animaciones">
			<div className={styles.demoRow} role="group" aria-label="Quién actúa">
				{CASTS.map(([id, label]) => (
					<button key={id} type="button" className={styles.demo} aria-pressed={cast === id} onClick={() => setCast(id)}>
						{label}
					</button>
				))}
			</div>
			{GROUPS.map(({ title, demos }) => (
				<div key={title} className={styles.demoRow} role="group" aria-label={title}>
					<b>{title}</b>
					{demos.map(([id, label]) => (
						<button key={id} type="button" className={styles.demo} onClick={() => show(id)}>
							{label}
						</button>
					))}
				</div>
			))}
			<div className={styles.demoRow}>
				<button type="button" className={styles.demo} onClick={() => show(last)}>
					Repetir
				</button>
				<button type="button" className={styles.demo} aria-pressed={isSlow} onClick={() => useStageStore.setState({ speed: isSlow ? 1 : SLOW })}>
					Cámara lenta
				</button>
			</div>
		</section>
	);
}
