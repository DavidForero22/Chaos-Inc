// src/components/game/lab/LabEffects.tsx
// Propuesta 3: el efecto, donde ocurre. Una copia en miniatura de la carta vuela
// desde quien la juega hasta cada objetivo y allí cae un sello con el resultado.

import { useLayoutEffect, useState } from "react";
import { useLabStore, type LabEffect } from "./simulation";
import styles from "./GameLab.module.css";

const FLIGHT_MS = 520;
const STAMP_MS = 1500;

interface Point {
	x: number;
	y: number;
}

/** Centro de la ficha de un jugador. Si tu ficha está oculta (pestaña «Estado» en móvil),
 *  el efecto sale o llega desde tu mano, abajo en el centro. */
const centerOf = (id: string): Point => {
	const el = document.querySelector<HTMLElement>(`[data-lab-player="${CSS.escape(id)}"]`);
	const r = el?.getBoundingClientRect();
	if (!r || r.width === 0) return { x: window.innerWidth / 2, y: window.innerHeight - 110 };
	// A la altura de la foto: en móvil la mitad de abajo de la ficha queda bajo la carpeta
	return { x: r.left + r.width / 2, y: r.top + r.height * 0.35 };
};

const shake = (id: string, tone: string) => {
	if (tone !== "bad" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	const el = document.querySelector<HTMLElement>(`[data-lab-player="${CSS.escape(id)}"]`);
	el?.animate(
		[{ translate: "0 0" }, { translate: "-5px 0" }, { translate: "5px 0" }, { translate: "-3px 0" }, { translate: "0 0" }],
		{ duration: 360, delay: FLIGHT_MS },
	);
};

function Effect({ effect }: { effect: LabEffect }) {
	const dropEffect = useLabStore((s) => s.dropEffect);
	const [points, setPoints] = useState<{ from: Point; hits: (Point & { text: string; tone: string })[] } | null>(null);

	useLayoutEffect(() => {
		const from = centerOf(effect.from);
		const hits = effect.hits.map((h) => ({ ...centerOf(h.to), text: h.text, tone: h.tone }));
		if (hits.length === 0) {
			dropEffect(effect.id);
			return;
		}
		setPoints({ from, hits });
		effect.hits.forEach((h) => shake(h.to, h.tone));
		const t = setTimeout(() => dropEffect(effect.id), FLIGHT_MS + STAMP_MS);
		return () => clearTimeout(t);
	}, [effect, dropEffect]);

	if (!points) return null;

	return (
		<>
			{points.hits.map((hit, i) => {
				const self = Math.hypot(hit.x - points.from.x, hit.y - points.from.y) < 10;
				return (
					<div key={i}>
						{!self && (
							<div
								className={styles.flyCard}
								style={
									{
										left: points.from.x,
										top: points.from.y,
										"--dx": `${hit.x - points.from.x}px`,
										"--dy": `${hit.y - points.from.y}px`,
										"--fly": `${FLIGHT_MS}ms`,
									} as React.CSSProperties
								}
							>
								{effect.image ? <img src={`/cards/${effect.image}`} alt="" /> : <span>{effect.cardName}</span>}
							</div>
						)}
						<div
							className={`${styles.stamp} ${styles[`stamp_${hit.tone}`]}`}
							style={
								{
									left: hit.x,
									top: hit.y,
									"--delay": `${self ? 80 : FLIGHT_MS}ms`,
									"--rot": `${(i % 2 ? 1 : -1) * (6 + (i % 3) * 3)}deg`,
								} as React.CSSProperties
							}
						>
							<small>{effect.cardName}</small>
							{hit.text}
						</div>
					</div>
				);
			})}
		</>
	);
}

export function LabEffects() {
	const effects = useLabStore((s) => s.effects);
	return (
		<div className={styles.effectLayer} aria-hidden="true">
			{effects.map((e) => (
				<Effect key={e.id} effect={e} />
			))}
		</div>
	);
}
