// src/components/festive/Decorations.tsx
// Adornos de temporada de la carpeta. Son decorativos: ni reciben el foco ni los lee el lector de pantalla.

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import type { Festivity } from "../../utils/festivities";
import { LIGHT, branches, scatterBeside, scatterFloor } from "./desk";
import { COBWEB, garland } from "./garland";
import { BUTTON_SHAPE, HOLE_RING } from "./paper";
import styles from "./Decorations.module.css";

export { underline } from "./paper";

interface Props {
	festivity: Festivity;
}

/** Luz de la mesa y restos junto al pie. Va dentro del fondo de la página */
export function DeskLight({ festivity }: Props) {
	const { tint, glow } = LIGHT[festivity];
	const floor = useMemo(() => scatterFloor(festivity), [festivity]);
	return (
		<div className={styles.desk} aria-hidden="true">
			<div className={styles.light} style={{ backgroundColor: tint, backgroundImage: glow || undefined }} />
			{festivity === "easter" && <div className={styles.dawn} />}
			<div className={styles.top} style={{ backgroundImage: floor }} />
			<div className={styles.floor} style={{ backgroundImage: floor }} />
		</div>
	);
}

/** Ramas y restos que quedan por debajo de la carpeta. Se colocan respecto a ella */
export function BehindFolder({ festivity }: Props) {
	const images = useMemo(() => ({ top: branches(festivity, "top"), bottom: branches(festivity, "bottom"), left: scatterBeside(festivity, "left"), right: scatterBeside(festivity, "right") }), [festivity]);
	return (
		<div className={styles.behind} aria-hidden="true">
			<div className={`${styles.side} ${styles.left}`} style={{ backgroundImage: images.left }} />
			<div className={`${styles.side} ${styles.right}`} style={{ backgroundImage: images.right }} />
			<img className={`${styles.branch} ${styles.branchTop}`} src={images.top} alt="" />
			<img className={`${styles.branch} ${styles.branchBottom}`} src={images.bottom} alt="" />
		</div>
	);
}

/** Guirnalda del canto de la carpeta: quieta hasta que se le pasa el ratón */
export function Garland({ festivity }: Props) {
	const box = useRef<HTMLDivElement>(null);
	const [width, setWidth] = useState(0);

	useEffect(() => {
		const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
		observer.observe(box.current!);
		return () => observer.disconnect();
	}, []);

	const scale = width < 700 ? 0.56 : 0.86;
	const html = useMemo(() => ({ __html: width ? garland(festivity, width, scale) : "" }), [festivity, width, scale]);

	/** El adorno tocado se balancea y arrastra un poco a los de al lado */
	const swing = (event: PointerEvent) => {
		const touched = (event.target as Element).closest<SVGElement>("[data-swing]");
		if (!touched || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const items = [...box.current!.querySelectorAll<SVGElement>("[data-swing]")];
		const index = items.indexOf(touched);
		for (let distance = -2; distance <= 2; distance++) {
			const item = items[index + distance];
			if (!item || item.getAnimations().length) continue;
			const force = 1 - Math.abs(distance) * 0.3;
			item.animate(
				[0, 11, -8, 4, -2, 0].map((angle) => ({ transform: `rotate(${angle * force}deg)` })),
				{ duration: 1800, delay: Math.abs(distance) * 80, easing: "ease-in-out" },
			);
		}
	};

	return (
		<div ref={box} className={styles.garland} aria-hidden="true" onPointerOver={swing}>
			<svg width={width} height="10" dangerouslySetInnerHTML={html} />
			{festivity === "halloween" && <svg className={styles.cobweb} width="1" height="1" viewBox="0 0 1 1" dangerouslySetInnerHTML={{ __html: COBWEB }} />}
		</div>
	);
}

/** Refuerzo de papel alrededor de un agujero de la hoja */
export function HoleRing({ festivity }: Props) {
	return <svg className={styles.ring} viewBox="-34 -34 68 68" aria-hidden="true" dangerouslySetInnerHTML={{ __html: HOLE_RING[festivity] }} />;
}

/** Silueta del botón de volver arriba, detrás de la flecha */
export function ButtonShape({ festivity }: Props) {
	return <svg className={styles.buttonShape} viewBox="-28 -28 56 56" aria-hidden="true" dangerouslySetInnerHTML={{ __html: BUTTON_SHAPE[festivity] }} />;
}
